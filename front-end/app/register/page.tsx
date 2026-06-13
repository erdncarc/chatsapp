"use client";

import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import axios from "axios";

export default function Main() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const register = async (e: React.FormEvent) => {
    e.preventDefault();

    await axios
      .post("http://localhost:8000/users/register/", {
        name: name,
        username: username,
        password: password,
      })
      .then((response) => {
        toast.success(response.data.message);
        router.replace("/login/");
      })
      .catch((error) => toast.error(error.response.data.detail));
  };

  return (
    <form onSubmit={register}>
      <h1>Register</h1>

      <input
        type="text"
        placeholder="Name-Surname"
        required
        onChange={(e) => setName(e.target.value)}
      />

      <br />
      <br />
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
      <button type="submit">Submit</button>
      <Link href="/login/" style={{ marginLeft: "75px" }}>
        Login
      </Link>
    </form>
  );
}
