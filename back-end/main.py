from fastapi import FastAPI, HTTPException, Depends, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from database import engine, get_db
from sqlalchemy.orm import Session
import models, schemas, utils, json

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
models.Base.metadata.create_all(bind=engine)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    openapi_schema = get_openapi(
        title="My API",
        version="1.0.0",
        description="JWT Auth destekli Swagger",
        routes=app.routes,
    )
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
    }
    for path in openapi_schema["paths"]:
        for method in openapi_schema["paths"][path]:
            openapi_schema["paths"][path][method]["security"] = [{"BearerAuth": []}]
    app.openapi_schema = openapi_schema
    return app.openapi_schema
app.openapi = custom_openapi


@app.websocket("/ws/")
async def websocket_endpoint(
    websocket: WebSocket, token: str = Query(...), db: Session = Depends(get_db)
):
    try:
        user = utils.decode_token_ws(token, db)
    except ValueError as e:
        print("Token error")
        await websocket.close(code=1008)
        return

    await websocket.accept()
    utils.active_connections[user.id] = websocket
    print(f"{user.id} connected")

    try:
        while True:
            data = await websocket.receive_text()
            parsed = json.loads(data)
            receiver_id = parsed.get("to")
            content = parsed.get("content")

            new_msg = models.Messages(
                sender_id=user.id,
                receiver_id=receiver_id,
                content=content,
            )
            db.add(new_msg)
            db.commit()
            db.refresh(new_msg)

            await utils.send_to(
                receiver_id,
                {
                    "id": new_msg.id,
                    "sender_id": new_msg.sender_id,
                    "receiver_id": new_msg.receiver_id,
                    "content": new_msg.content,
                    "timestamp": new_msg.timestamp.isoformat(),
                },
            )

            await utils.send_to(
                user.id,
                {
                    "id": new_msg.id,
                    "sender_id": new_msg.sender_id,
                    "receiver_id": new_msg.receiver_id,
                    "content": new_msg.content,
                    "timestamp": new_msg.timestamp.isoformat(),
                },
            )

    except WebSocketDisconnect:
        print(f"{user.id} disconnected")
        if user.id in utils.active_connections:
            del utils.active_connections[user.id]


@app.post("/users/register/")
def register(user: schemas.UserRegister, db: Session = Depends(get_db)):
    existing_user = (
        db.query(models.Users).filter(models.Users.username == user.username).first()
    )
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")

    hashed_pw = utils.hash_password(user.password)
    new_user = models.Users(
        name=user.name,
        username=user.username,
        password=hashed_pw,
        friends=[],
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {"message": "Registration successful"}


@app.post("/users/login/")
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    existing_user = (
        db.query(models.Users).filter(models.Users.username == user.username).first()
    )
    if not existing_user:
        raise HTTPException(status_code=400, detail="User doesn't exists")

    if utils.verify_password(user.password, existing_user.password):
        token = utils.create_token(data={"sub": str(existing_user.id)})
        return {
            "message": "Sign in successful",
            "user": {"access_token": token, "token_type": "bearer"},
        }
    else:
        raise HTTPException(status_code=400, detail="Wrong password")


@app.get("/users/search/", response_model=list[schemas.Search])
def search_users(
    query: str,
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    friend_ids = current_user.friends

    sent_requests = (
        db.query(models.Requests.to_id)
        .filter(models.Requests.from_id == current_user.id)
        .all()
    )
    sent_ids = [r[0] for r in sent_requests]

    received_requests = (
        db.query(models.Requests.from_id)
        .filter(models.Requests.to_id == current_user.id)
        .all()
    )
    received_ids = [r[0] for r in received_requests]

    excluded_ids = friend_ids + sent_ids + received_ids + [current_user.id]
    return (
        db.query(models.Users)
        .filter(
            models.Users.username.ilike(f"%{query}%"),
            ~models.Users.id.in_(excluded_ids),
        )
        .all()
    )


@app.get("/get-friends/", response_model=list[schemas.Friend])
def get_friends(
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    friends_data = []
    for friend_id in current_user.friends:
        friend = db.query(models.Users).filter(models.Users.id == friend_id).first()
        if friend:
            friends_data.append(friend)
    return friends_data


@app.get("/messages/")
def get_messages(
    friend_id: int,
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Messages)
        .filter(
            (
                (models.Messages.sender_id == current_user.id)
                & (models.Messages.receiver_id == friend_id)
            )
            | (
                (models.Messages.sender_id == friend_id)
                & (models.Messages.receiver_id == current_user.id)
            )
        )
        .order_by(models.Messages.timestamp.asc())
        .all()
    )


@app.post("/friends-request/{to_id}")
def send_request(
    to_id: int,
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    friend_request = models.Requests(from_id=current_user.id, to_id=to_id)
    db.add(friend_request)
    db.commit()
    return {"message": "Request sent"}


@app.get("/friends-requests/incoming/", response_model=list[schemas.IncomingRequest])
def get_incoming_requests(
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    requests = (
        db.query(models.Requests.id, models.Requests.from_id, models.Users.username)
        .join(models.Users, models.Users.id == models.Requests.from_id)
        .filter(models.Requests.to_id == current_user.id)
        .all()
    )

    return [
        schemas.IncomingRequest(id=r[0], from_id=r[1], from_name=r[2]) for r in requests
    ]


@app.post("/friends-requests/accept/{request_id}")
def accept_request(
    request_id: int,
    current_user: models.Users = Depends(utils.decode_token),
    db: Session = Depends(get_db),
):
    friend_request = (
        db.query(models.Requests).filter(models.Requests.id == request_id).first()
    )
    if not friend_request:
        raise HTTPException(status_code=404, detail="Friend request not found")

    requester_id = friend_request.from_id
    receiver_id = friend_request.to_id

    if receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    user = db.query(models.Users).filter(models.Users.id == receiver_id).first()
    friend = db.query(models.Users).filter(models.Users.id == requester_id).first()

    user.friends = user.friends + [requester_id]
    friend.friends = friend.friends + [receiver_id]

    db.delete(friend_request)
    db.commit()

    return {"message": "Friend added successfully"}


@app.post("/friends-requests/reject/{request_id}")
def reject_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.Users = Depends(utils.decode_token),
):
    friend_request = (
        db.query(models.Requests).filter(models.Requests.id == request_id).first()
    )
    if not friend_request:
        raise HTTPException(status_code=404, detail="Friend request not found")

    if friend_request.to_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    db.delete(friend_request)
    db.commit()

    return {"message": "Friend request rejected"}
