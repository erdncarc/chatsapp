"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import axios from "axios";

export default function Main() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const login = async (e: React.FormEvent) => {
    e.preventDefault();

    await axios
      .post("http://localhost:8000/users/login/", {
        username: username,
        password: password,
      })
      .then((response) => {
        const token = response.data.user.access_token;
        localStorage.setItem("token", token);

        toast.success(response.data.message);
        router.replace("/");
      })
      .catch((error) => toast.error(error.response.data.detail));
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) router.replace("/");
  }, []);

  return (
    <form onSubmit={login}>
      <h1>Login</h1>

      <input
        type="text"
        placeholder="Username"
        required
        onChange={(e) => setUsername(e.target.value)}
      />

      <br />
      <br />
      <input
        type="password"
        placeholder="Password"
        required
        onChange={(e) => setPassword(e.target.value)}
      />

      <br />
      <br />
      <button type="submit">Login</button>
      <Link href="/register/" style={{ marginLeft: "70px" }}>
        Register
      </Link>
    </form>
  );
}
