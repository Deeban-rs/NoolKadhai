import { useState } from "react";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth`;

export const CustomerAuth = ({ onLoginSuccess, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!isLogin && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? "/login" : "/register";

      const payload = isLogin
        ? { email: email.trim(), password }
        : {
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
          };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (isLogin) {
        if (!data.token || !data.user) {
          throw new Error("Invalid login response from the server.");
        }

        onLoginSuccess({
          user: data.user,
          token: data.token,
        });
      } else {
        setMessage("Registration successful! You can now log in.");
        setIsLogin(true);
        setName("");
        setPhone("");
        setPassword("");
      }
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError("");
    setMessage("");
    setPassword("");
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 py-6">
      <div className="relative w-full max-w-md rounded-2xl border border-[#D8BFA0] bg-[#FFF8ED] p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-2xl text-[#765C4D] hover:text-[#5A171B]"
          aria-label="Close authentication form"
        >
          &times;
        </button>

        <div className="mb-6 text-center">
          <p className="mb-2 text-xs uppercase tracking-[0.3em] text-[#B47A24]">
            NOOL KADHAI
          </p>

          <h2 className="text-2xl font-semibold text-[#5A171B]">
            {isLogin ? "Welcome Back" : "Create Your Account"}
          </h2>

          <p className="mt-2 text-sm text-[#765C4D]">
            {isLogin
              ? "Sign in to continue your shopping journey."
              : "Join us and discover handcrafted collections."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <label
                  htmlFor="customer-name"
                  className="mb-1 block text-sm font-medium text-[#5A171B]"
                >
                  Full Name
                </label>

                <input
                  id="customer-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                  className="w-full rounded-lg border border-[#D8BFA0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B47A24]"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-phone"
                  className="mb-1 block text-sm font-medium text-[#5A171B]"
                >
                  Phone Number (Optional)
                </label>

                <input
                  id="customer-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  className="w-full rounded-lg border border-[#D8BFA0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B47A24]"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="customer-email"
              className="mb-1 block text-sm font-medium text-[#5A171B]"
            >
              Email Address
            </label>

            <input
              id="customer-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-[#D8BFA0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B47A24]"
            />
          </div>

          <div>
            <label
              htmlFor="customer-password"
              className="mb-1 block text-sm font-medium text-[#5A171B]"
            >
              Password
            </label>

            <input
              id="customer-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={6}
              required
              className="w-full rounded-lg border border-[#D8BFA0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B47A24]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#5A171B] px-4 py-3 text-sm font-semibold uppercase tracking-wider text-[#FFF8ED] transition-colors hover:bg-[#765C4D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Login"
                : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#765C4D]">
          {isLogin
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            type="button"
            onClick={switchMode}
            className="ml-2 font-semibold text-[#5A171B] underline underline-offset-4 hover:text-[#B47A24]"
          >
            {isLogin ? "Register" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
};