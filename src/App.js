import React, { useState, useEffect } from 'react';
import './App.css';
import { auth, db } from './firebase'; 
import { 
  onAuthStateChanged, 
  signOut, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from "firebase/auth"; 
import { doc, onSnapshot, setDoc } from "firebase/firestore"; 
import { jsPDF } from "jspdf"; 

function App() {
  const [user, setUser] = useState(null);
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTool, setActiveTool] = useState("Smart Creator");
  
  // Login/Signup States
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [access, setAccess] = useState({
    isBasic: true,
    isPro: false,
    isOTO1: false,
    hasDownsell: false
  });

  // --- NEW: FORMAT OUTPUT FUNCTION ---
  // ఇది AI ఇచ్చిన ట్యాగ్స్ ని విడదీసి రంగుల్లో చూపిస్తుంది
  const formatOutput = (text) => {
    if (!text) return null;
    if (text.includes("AI is generating") || text.includes("Backend error")) {
      return <p style={{ color: '#94a3b8' }}>{text}</p>;
    }

    const headline = text.match(/\[HEADLINE\](.*?)\[\/HEADLINE\]/s)?.[1] || "";
    const body = text.match(/\[BODY\](.*?)\[\/BODY\]/s)?.[1] || text;
    const cta = text.match(/\[CTA\](.*?)\[\/CTA\]/s)?.[1] || "";

    return (
      <div style={{ textAlign: 'left', lineHeight: '1.6' }}>
        {headline && (
          <h3 style={{ color: '#38bdf8', fontWeight: 'bold', marginBottom: '12px', borderBottom: '1px solid #334155', paddingBottom: '8px', fontSize: '18px' }}>
            🎯 {headline.trim()}
          </h3>
        )}
        <div style={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', marginBottom: '20px', fontSize: '15px' }}>
          {body.trim()}
        </div>
        {cta && (
          <div style={{ background: 'rgba(56, 189, 248, 0.1)', padding: '12px', borderRadius: '8px', borderLeft: '4px solid #38bdf8', fontWeight: 'bold', color: '#38bdf8' }}>
            🚀 {cta.trim()}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        document.title = "VEDAX AI - Dashboard";
        const userDocRef = doc(db, "users", u.uid);
        const unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setAccess({
              isBasic: true,
              isPro: data.isPro || false,
              isOTO1: data.isOTO1 || false,
              hasDownsell: data.hasDownsell || false
            });
          }
        });
        return () => unsubscribeDoc();
      } else {
        setUser(null);
        document.title = "VEDAX AI - Login";
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!email || !password) return alert("Email and Password enter chey boss!");
    try {
      setLoading(true);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const newUser = userCredential.user;
      await setDoc(doc(db, "users", newUser.uid), {
        email: newUser.email,
        isPro: false,
        isOTO1: false,
        hasDownsell: false,
        createdAt: new Date()
      });
      alert("Account Created Successfully! Welcome to VEDAX AI.");
    } catch (error) {
      alert("Signup Failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return alert("Email and Password enter chey boss!");
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      alert("Login Failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    window.location.reload(); 
  };

  const generateLeadMagnetPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42); 
    doc.rect(0, 0, 210, 297, 'F');
    doc.setTextColor(56, 189, 248);
    doc.setFontSize(22);
    doc.text("VEDAX AI: Lead Magnet Report", 20, 30);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    const splitText = doc.splitTextToSize(result, 170);
    doc.text(splitText, 20, 50);
    doc.save("VEDAX_LeadMagnet_DFY.pdf");
  };

  const selectTool = (toolName, isLocked) => {
    if (isLocked) return alert("Unlock this DFY Tool to proceed! 💎");
    setActiveTool(toolName);
    setResult("");
    setInput("");
  };

  const handleMagic = async () => {
    if (!input) return alert("Type chey boss!");
    setLoading(true);
    setResult("AI is generating your DFY assets...");
    let systemInstruction = "";
    if (activeTool === "Smart Creator") {
      systemInstruction = "Create a Facebook/Instagram Ad. Format: [HEADLINE], [BODY], [CTA].";
    } else if (activeTool === "Smart Creator PRO") {
      systemInstruction = "PRO MODE: Give 3 Headline variants, 5 Hooks, and full Ad Body. Use tags [HEADLINE], [BODY], [CTA].";
    } else if (activeTool === "Lead Magnet Agent") {
      systemInstruction = "Create a Lead Magnet structure. Use tags [HEADLINE], [BODY], [CTA].";
    } else if (activeTool === "FB Simple Ideas") {
      systemInstruction = "Give 3 Facebook post ideas with AI IMAGE PROMPTS. Use tags [HEADLINE], [BODY], [CTA].";
    }

    try {
      const response = await fetch('https://vedax-backend.onrender.com/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: `TOOL: ${activeTool}. TASK: ${systemInstruction}. USER INPUT: ${input}` })
      });
      const data = await response.json();
      setResult(data.output);
    } catch (error) {
      setResult("Backend error! Server check chey boss.");
    }
    setLoading(false);
  };

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', fontFamily: "'Inter', sans-serif" }}>
        <div style={{ width: '100%', maxWidth: '400px', textAlign: 'center', padding: '40px', background: '#1e293b', borderRadius: '20px', border: '1px solid #334155', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
          <h1 style={{ color: '#38bdf8', marginBottom: '10px' }}>VEDAX AI</h1>
          <form onSubmit={isSignup ? handleSignup : handleInlineLogin}>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} required />
            <div style={{ position: 'relative', width: '100%' }}>
              <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} required />
              <span onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '15px', top: '12px', cursor: 'pointer', color: '#94a3b8', fontSize: '18px' }}>
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </span>
            </div>
            <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', backgroundColor: '#38bdf8', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', color: '#0f172a', marginTop: '10px' }}>
              {loading ? "Processing..." : (isSignup ? "Register & Access 🚀" : "Login to Dashboard 🚀")}
            </button>
          </form>
          <p onClick={() => { setIsSignup(!isSignup); setShowPassword(false); }} style={{ color: '#38bdf8', fontSize: '14px', marginTop: '20px', cursor: 'pointer', textDecoration: 'underline' }}>
            {isSignup ? "Already have an account? Login here" : "New User? Create Account here"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container" style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: 'white', fontFamily: "'Inter', sans-serif" }}>
      <div className="sidebar" style={{ width: '280px', backgroundColor: 'rgba(30, 41, 59, 0.7)', padding: '20px', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
        <h1 style={{ color: '#38bdf8' }}>VEDAX AI</h1>
        <div className="menu-list" style={{ marginTop: '30px', flex: 1 }}>
          <div onClick={() => selectTool("Smart Creator", !access.isBasic)} style={menuItemStyle(activeTool === "Smart Creator")}>🚀 Smart Creator (Basic)</div>
          <div onClick={() => selectTool("Smart Creator PRO", !access.isPro)} style={menuItemStyle(activeTool === "Smart Creator PRO")}>💎 Smart Creator PRO {!access.isPro && "🔒"}</div>
          <div onClick={() => selectTool("Lead Magnet Agent", !access.isOTO1)} style={menuItemStyle(activeTool === "Lead Magnet Agent")}>🔥 Lead Magnet Agent {!access.isOTO1 && "🔒"}</div>
          <div onClick={() => selectTool("FB Simple Ideas", !access.hasDownsell)} style={menuItemStyle(activeTool === "FB Simple Ideas")}>🍂 FB Simple Ideas {!access.hasDownsell && "🔒"}</div>
        </div>
        <button onClick={handleLogout} style={logoutStyle}>Logout</button>
      </div>

      <div className="main-content" style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <h2 style={{ color: '#38bdf8', marginBottom: '30px' }}>{activeTool} DFY Portal</h2>
          <div style={{ backgroundColor: '#1e293b', padding: '25px', borderRadius: '15px', border: '1px solid #334155' }}>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Enter details for ${activeTool}...`} style={textareaStyle} />
            <button onClick={handleMagic} disabled={loading} style={magicButtonStyle}>
              {loading ? "Creating Magic..." : "Generate DFY Assets ✨"}
            </button>
          </div>
          {result && (
            <div style={{ marginTop: '40px' }}>
              <div style={resultBoxStyle}>
                {/* --- UPDATED: ఫలితాన్ని అందంగా చూపించడం --- */}
                {formatOutput(result)}
                <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button onClick={() => { navigator.clipboard.writeText(result.replace(/\[.*?\]/g, '')); alert("Copied Text (without tags)! 📋"); }} style={dfyButtonStyle("#334155")}>📋 Copy Text</button>
                    {activeTool === "Lead Magnet Agent" && <button onClick={generateLeadMagnetPDF} style={dfyButtonStyle("#22c55e")}>📥 Download PDF</button>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Styles remain same as your script
const inputStyle = { width: '100%', padding: '12px', marginBottom: '15px', borderRadius: '8px', border: '1px solid #334155', background: '#0f172a', color: 'white', outline: 'none', boxSizing: 'border-box' };
const menuItemStyle = (isActive) => ({ padding: '12px', marginBottom: '8px', borderRadius: '8px', backgroundColor: isActive ? 'rgba(56, 189, 248, 0.1)' : 'transparent', color: isActive ? '#38bdf8' : '#94a3b8', cursor: 'pointer', border: isActive ? '1px solid #38bdf8' : '1px solid transparent', fontSize: '14px' });
const textareaStyle = { width: '100%', height: '100px', padding: '15px', borderRadius: '10px', backgroundColor: '#0f172a', color: 'white', border: '1px solid #334155', boxSizing: 'border-box', outline: 'none' };
const magicButtonStyle = { width: '100%', padding: '15px', marginTop: '15px', backgroundColor: '#38bdf8', border: 'none', borderRadius: '10px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', color: '#0f172a' };
const resultBoxStyle = { padding: '25px', backgroundColor: '#1e293b', borderRadius: '12px', borderLeft: '5px solid #38bdf8', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' };
const dfyButtonStyle = (bg) => ({ padding: '8px 15px', backgroundColor: bg, color: 'white', border: 'none', borderRadius: '5px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' });
const logoutStyle = { marginTop: 'auto', backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #ef4444', padding: '8px', borderRadius: '6px', cursor: 'pointer', width: '100%' };

export default App;