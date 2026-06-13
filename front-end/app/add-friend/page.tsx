"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import axios from "axios";

type User = {
  id: number;
  username: string;
};

type Request = {
  id: number;
  from_id: number;
  from_name: string;
};

export default function FriendSearch() {
  const router = useRouter();

  const [results, setResults] = useState<User[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);

  const search = async (query: string) => {
    const token = localStorage.getItem("token");
    await axios
      .get(`http://localhost:8000/users/search/?query=${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setResults(res.data))
      .catch((err) => console.log(err.response));
  };

  const sendRequest = async (to_id: number) => {
    const token = localStorage.getItem("token");
    await axios
      .post(
        `http://localhost:8000/friends-request/${to_id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => toast.success(res.data.message))
      .catch((err) => console.log(err.response));
    setResults((prev) => prev.filter((r) => r.id !== to_id));
  };

  const accept = async (requestId: number) => {
    const token = localStorage.getItem("token");
    await axios
      .post(
        `http://localhost:8000/friends-requests/accept/${requestId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => toast.success(res.data.message))
      .catch((err) => console.log(err.response));
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  const reject = async (requestId: number) => {
    const token = localStorage.getItem("token");
    await axios
      .post(
        `http://localhost:8000/friends-requests/reject/${requestId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => toast.error(res.data.message))
      .catch((err) => console.log(err.response));
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
    search("");
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) router.replace("/login/");
    else {
      axios
        .get("http://localhost:8000/friends-requests/incoming/", {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => setRequests(res.data))
        .catch((err) => console.log(err.response));
    }
    search("");
  }, []);

  return (
    <>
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
          placeholder="Search a user"
          onChange={(e) => {
            search(e.target.value);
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
          style={{
            padding: "10px 15px",
            backgroundColor: "#713519",
            color: "white",
            border: "none",
            borderRadius: "10px",
            cursor: "pointer",
          }}
        >
          Search
        </button>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          borderTop: "20px",
        }}
      >
        {results.map((item) => (
          <button
            onClick={() => sendRequest(item.id)}
            key={item.id}
            style={{
              padding: "10px 15px",
              borderRadius: "20px",
              backgroundColor: "#DFDDD1",
              color: "black",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            {item.username} +
          </button>
        ))}
      </div>

      <div style={{ padding: "10px" }}>
        <h3>Requests</h3>
        {requests.map((req) => (
          <div key={req.id}>
            <button
              style={{
                padding: "10px 15px",
                borderRadius: "20px",
                backgroundColor: "#DFDDD1",
                color: "black",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              disabled
            >
              {req.from_name}
            </button>

            <button
              onClick={() => accept(req.id)}
              style={{
                padding: "10px 15px",
                borderRadius: "20px",
                backgroundColor: "#454F2C",
                color: "black",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              +
            </button>

            <button
              onClick={() => reject(req.id)}
              style={{
                padding: "10px 15px",
                borderRadius: "20px",
                backgroundColor: "#713519",
                color: "black",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              -
            </button>
            <br />
            <br />
          </div>
        ))}
      </div>
    </>
  );
}
