import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Building2, Check, Eye, EyeOff, Loader2, LockKeyhole, LogIn, ShieldCheck, User2 } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import logoHsjch from "../asset/LOGO_HSJCH.png";
import "./Login.css";

function HospitalMark({ compact = false }) {
  return (
    <div className={`login-logo ${compact ? "login-logo--small" : ""}`}>
      <img src={logoHsjch} alt="Hospital San Jose de Chincha" />
    </div>
  );
}

function StatCard({ icon: Icon, value, label, delay }) {
  return (
    <article className="login-stat" style={{ animationDelay: delay }}>
      <div className="login-stat__icon">
        <Icon size={28} strokeWidth={1.9} />
      </div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}

function LoginField({ label, icon: Icon, error, trailing, children }) {
  return (
    <label className="login-field">
      <span className="login-field__label">{label}</span>
      <div className={`login-field__control ${error ? "login-field__control--error" : ""}`}>
        <Icon className="login-field__icon" size={20} strokeWidth={1.9} />
        {children}
        {trailing}
      </div>
      {error ? <span className="login-field__error">{error}</span> : null}
    </label>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const particlesCanvasRef = useRef(null);
  const login = useAuthStore((state) => state.login);
  const storeError = useAuthStore((state) => state.error);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(Boolean(localStorage.getItem("hsjch.rememberUser")));
  const [shakeCard, setShakeCard] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    defaultValues: {
      username: localStorage.getItem("hsjch.rememberUser") || "",
      password: ""
    }
  });

  const submitLogin = async (values) => {
    setLoading(true);
    setServerError("");

    try {
      await login(values);
      if (rememberUser) {
        localStorage.setItem("hsjch.rememberUser", values.username);
      } else {
        localStorage.removeItem("hsjch.rememberUser");
      }
      navigate("/dashboard");
    } catch (error) {
      setServerError(error.message);
      window.setTimeout(() => setServerError(""), 3200);
    } finally {
      setLoading(false);
    }
  };

  function handleInvalidSubmit() {
    setShakeCard(true);
    window.setTimeout(() => setShakeCard(false), 420);
  }

  useEffect(() => {
    const canvas = particlesCanvasRef.current;
    if (!canvas) return undefined;

    const context = canvas.getContext("2d");
    let animationFrame = 0;
    let particles = [];

    function resizeCanvas() {
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      particles = Array.from({ length: 34 }, (_, index) => ({
        x: ((index * 97) % Math.max(width, 1)) + Math.random() * 18,
        y: ((index * 53) % Math.max(height, 1)) + Math.random() * 18,
        radius: 1 + Math.random() * 1.2,
        speedX: -0.05 + Math.random() * 0.1,
        speedY: -0.08 - Math.random() * 0.08,
        opacity: 0.2 + Math.random() * 0.38
      }));
    }

    function drawParticles() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      context.clearRect(0, 0, width, height);
      particles.forEach((particle) => {
        particle.x += particle.speedX;
        particle.y += particle.speedY;

        if (particle.y < -8) particle.y = height + 8;
        if (particle.x < -8) particle.x = width + 8;
        if (particle.x > width + 8) particle.x = -8;

        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255,255,255,${particle.opacity})`;
        context.shadowBlur = 10;
        context.shadowColor = "rgba(33,150,243,0.6)";
        context.fill();
      });

      animationFrame = window.requestAnimationFrame(drawParticles);
    }

    resizeCanvas();
    drawParticles();
    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <div className="login-screen">
      <div className="login-bg" />
      <canvas ref={particlesCanvasRef} className="login-particle-canvas" aria-hidden="true" />
      <svg className="login-waves" viewBox="0 0 1600 360" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-80 220 C 140 140, 300 318, 520 230 C 760 134, 890 118, 1120 210 C 1330 294, 1470 170, 1680 238" />
        <path d="M-80 258 C 150 174, 330 334, 560 258 C 800 178, 940 150, 1160 242 C 1355 324, 1495 214, 1680 276" />
        <path d="M-90 298 C 160 220, 360 360, 600 300 C 850 236, 1000 188, 1210 286 C 1395 372, 1510 260, 1690 318" />
        <path d="M-100 334 C 180 260, 420 382, 690 326 C 940 274, 1100 232, 1300 318 C 1468 390, 1560 318, 1700 348" />
      </svg>

      <main className="login-layout">
        <section className="login-brand" aria-label="Identidad institucional">
          <div className="login-brand__heading">
            <HospitalMark />
            <div className="login-brand__text">
              <h1>
                HOSPITAL SAN JOSE
                <span>DE CHINCHA</span>
              </h1>
            </div>
          </div>

          <div className="login-brand__divider" />
          <p className="login-tagline">
            Comprometidos con <span>tu salud y bienestar</span>
          </p>

          <div className="login-stats">
            <StatCard icon={Building2} value="30+" label="Establecimientos conectados" delay="0.38s" />
            <StatCard icon={ShieldCheck} value="24/7" label="Acceso local al sistema" delay="0.5s" />
          </div>
        </section>

        <section className="login-panel" aria-label="Ingreso al sistema">
          <form
            className={`login-card ${shakeCard ? "login-card--shake" : ""}`}
            onSubmit={handleSubmit(submitLogin, handleInvalidSubmit)}
          >
            <div className="login-card__shine" />
            <HospitalMark compact />
            <p className="login-card__eyebrow">INGRESO AL SISTEMA</p>
            <h2>Bienvenido de nuevo</h2>

            <div className="login-form">
              <LoginField label="Usuario" icon={User2} error={errors.username?.message}>
                <input
                  {...register("username", {
                    required: "El usuario es obligatorio",
                    minLength: { value: 3, message: "Minimo 3 caracteres" }
                  })}
                  autoComplete="username"
                  placeholder="admin"
                />
              </LoginField>

              <LoginField
                label="Contrasena"
                icon={LockKeyhole}
                error={errors.password?.message}
                trailing={
                  <button
                    type="button"
                    className="login-field__toggle"
                    aria-label={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                }
              >
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", {
                    required: "La contrasena es obligatoria",
                    minLength: { value: 4, message: "Minimo 4 caracteres" }
                  })}
                  autoComplete="off"
                  placeholder="Ingresa tu contrasena"
                />
              </LoginField>

              <label className="login-remember">
                <input
                  type="checkbox"
                  checked={rememberUser}
                  onChange={(event) => setRememberUser(event.target.checked)}
                />
                <span className="login-remember__box">
                  <Check size={14} strokeWidth={3} />
                </span>
                Recordar usuario
              </label>
            </div>

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? <Loader2 className="login-submit__spinner" size={22} /> : <LogIn size={24} />}
              {loading ? "Verificando..." : "Ingresar al sistema"}
            </button>
          </form>
        </section>
      </main>

      {(serverError || storeError) ? (
        <div className="login-toast" role="alert">
          {serverError || storeError}
        </div>
      ) : null}
    </div>
  );
}
