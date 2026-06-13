from pydantic import BaseModel


class UserRegister(BaseModel):
    name: str
    username: str
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class Friend(BaseModel):
    id: int
    name: str


class Search(BaseModel):
    id: int
    username: str

    model_config = {"from_attributes": True}


class IncomingRequest(BaseModel):
    id: int
    from_id: int
    from_name: str

    model_config = {"from_attributes": True}
