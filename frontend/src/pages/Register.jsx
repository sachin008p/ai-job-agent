import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import api from "../api";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const payload = {
        name,
        email,
        password,
        role: "ROLE_USER",
        skills: ""
      };
      const response = await api.post("/auth/register", payload);
      const token = response.data.token;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(response.data));
      window.dispatchEvent(new Event("auth-change"));
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-visual-content">
          <span className="auth-spark"><Sparkles size={17} /> Your next chapter starts here</span>
          <h1>Make your next move<br /><i>your best one.</i></h1>
          <p>Create a free account to find roles that fit your skills, keep applications organized, and move forward with confidence.</p>
          <div className="auth-points">
            <span><Check /> Discover opportunities matched to you</span>
            <span><Check /> Keep your job search in one place</span>
            <span><Check /> Get started in just a few minutes</span>
          </div>
        </div>
        <div className="auth-visual-orb orb-one" />
        <div className="auth-visual-orb orb-two" />
      </div>
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-symbol">✦</span> AI Job <em>Agent</em></div>
          <div className="auth-form-heading">
            <p className="kicker">Start for free</p>
            <h2>Create your account</h2>
            <p>Set up your workspace and take the next step in your career.</p>
          </div>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-input-group">
              <label htmlFor="name">Full name</label>
              <div className="auth-input"><UserRound size={18} /><input id="name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></div>
            </div>
            <div className="auth-input-group">
              <label htmlFor="email">Email address</label>
              <div className="auth-input"><Mail size={18} /><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
            </div>
            <div className="auth-input-group">
              <label htmlFor="password">Password</label>
              <div className="auth-input"><LockKeyhole size={18} /><input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            </div>
            <button type="submit" className="auth-submit" disabled={isLoading}>{isLoading ? "Creating account..." : <>Create free account <ArrowRight size={17} /></>}</button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
          <p className="auth-legal">By creating an account, you agree to our Terms of Use and Privacy Policy.</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
