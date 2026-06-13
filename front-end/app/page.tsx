"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

type friends = {
  id: number;
  name: string;
};

type message = {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  timestamp: string;
};

export default function ChatPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<WebSocket>(null);

  const [messages, setMessages] = useState<message[]>([]);
  const [friends, setFriends] = useState<friends[]>([]);
  const [activeFriend, setActiveFriend] = useState(-1);
  const [message, setMessage] = useState("");

  const getFriends = async () => {
    const token = localStorage.getItem("token");
    await axios
      .get("http://localhost:8000/get-friends/", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => setFriends(response.data))
      .catch((error) => console.log(error.response));
  };

  const getMessages = () => {
    const token = localStorage.getItem("token");
    axios
      .get(`http://localhost:8000/messages/?friend_id=${activeFriend}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => setMessages(response.data))
      .catch((error) => console.log(error.response));
  };

  const sendMessage = () => {
    if (
      !message ||
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    )
      return;

    socketRef.current.send(
      JSON.stringify({
        to: activeFriend,
        content: message,
      })
    );
    setMessage("");
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (activeFriend === -1) return;
    const socket = new WebSocket(`ws://localhost:8000/ws/?token=${token}`);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const newMessage = JSON.parse(event.data);
      setMessages((prev) => [...prev, newMessage]);
    };

    return () => socket.close();
  }, [activeFriend]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) router.replace("/login/");
    else getFriends();
  }, []);

  useEffect(() => {
    if (activeFriend === -1) return;
    getMessages();
  }, [activeFriend]);

  useEffect(() => {
    //for scroll down
    if (activeFriend === -1) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const logout = () => {
    localStorage.removeItem("token");
    router.replace("/login/");
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "20px",
        }}
      >
        <button
          onClick={() => router.push("/add-friend/")}
          style={{
            padding: "10px 15px",
            borderRadius: "20px",
            backgroundColor: "#DFDDD1",
            color: "black",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          +
        </button>

        <button
          onClick={logout}
          style={{
            marginLeft: "380px",
            backgroundColor: "#713519",
            color: "white",
            padding: "10px 15px",
            borderRadius: "10px",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          Logout
        </button>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "20px",
        }}
      >
        {friends.map((friend) => (
          <button
            key={friend.id}
            onClick={() => setActiveFriend(friend.id)}
            style={{
              padding: "10px 15px",
              borderRadius: "20px",
              backgroundColor:
                activeFriend === friend.id ? "#262A18" : "#DFDDD1",
              color: activeFriend === friend.id ? "white" : "black",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            {friend.name}
          </button>
        ))}
      </div>

      {activeFriend != -1 && (
        <div>
          <div
            style={{
              height: "300px",
              width: "500px",
              overflowY: "scroll",
              backgroundColor: "#DFDDD1",
              borderRadius: "20px",
              scrollbarWidth: "none",
              padding: "5px",
            }}
          >
            {messages.map((msg) => {
              const isMine = msg.sender_id !== activeFriend;
              return (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    justifyContent: isMine ? "flex-end" : "flex-start",
                    marginBottom: "8px",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: isMine ? "#454F2C" : "#713519",
                      color: "white",
                      padding: "10px 15px",
                      borderRadius: "20px",
                      maxWidth: "60%",
                      wordBreak: "break-word",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              marginTop: "10px",
              width: "500px",
              padding: "5px",
            }}
          >
            <input
              type="text"
              value={message}
              placeholder="Write a message"
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: "10px",
                border: "1px solid #ccc",
                fontSize: "15px",
              }}
            />

            <button
              onClick={() => sendMessage()}
              style={{
                padding: "10px 15px",
                backgroundColor: "#713519",
                color: "white",
                border: "none",
                borderRadius: "10px",
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
