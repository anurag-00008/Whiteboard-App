import { useRef, useState, useEffect } from "react";

const COLORS = [
  "#000000", "#FF0000", "#00FF00", "#0000FF",
  "#FFFF00", "#FF00FF", "#00FFFF", "#FFA500",
  "#800080", "#808080"
];

const TOOLS = ["brush", "rectangle", "circle", "line", "triangle", "text"];

const Whiteboard = () => {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);

  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState("brush");
  const [textInput, setTextInput] = useState("");

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth * 0.8;
    canvas.height = 500;
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = color;
    ctxRef.current = ctx;
  }, []);

  // Update brush/ color without clearing canvas
  useEffect(() => {
    if (ctxRef.current) {
      ctxRef.current.strokeStyle = color;
      ctxRef.current.lineWidth = brushSize;
      ctxRef.current.fillStyle = color;
    }
  }, [color, brushSize]);

  // Save state
  const saveState = () => {
    const canvas = canvasRef.current;
    const image = canvas.toDataURL();
    setUndoStack((prev) => [...prev, image]);
  };

  const restoreState = (image) => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    const img = new Image();
    img.src = image;
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
  };

  const startDrawing = (e) => {
    const x = e.nativeEvent.offsetX;
    const y = e.nativeEvent.offsetY;
    setStartPos({ x, y });

    if (tool === "brush") {
      setDrawing(true);
      const ctx = ctxRef.current;
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (tool === "text") {
      const ctx = ctxRef.current;
      ctx.font = `${brushSize * 3}px Arial`;
      ctx.fillStyle = color;
      ctx.fillText(textInput, x, y);
      saveState();
    } else {
      setDrawing(true);
    }
  };

  const draw = (e) => {
    if (!drawing) return;
    const ctx = ctxRef.current;
    const x = e.nativeEvent.offsetX;
    const y = e.nativeEvent.offsetY;

    if (tool === "brush") {
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      // preview shapes
      const canvas = canvasRef.current;
      restoreState(undoStack[undoStack.length - 1] || "");
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;

      if (tool === "line") {
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else if (tool === "rectangle") {
        ctx.strokeRect(
          startPos.x,
          startPos.y,
          x - startPos.x,
          y - startPos.y
        );
      } else if (tool === "circle") {
        const radius = Math.sqrt(
          Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2)
        );
        ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (tool === "triangle") {
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(x, y);
        ctx.lineTo(2 * startPos.x - x, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  };

  const stopDrawing = () => {
    if (!drawing) return;
    setDrawing(false);
    saveState();
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const lastState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, prev.length - 1));
    setRedoStack((prev) => [...prev, lastState]);

    const previousState = undoStack[undoStack.length - 2];
    if (previousState) restoreState(previousState);
    else clearCanvas(false);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    restoreState(nextState);
    setUndoStack((prev) => [...prev, nextState]);
  };

  const clearCanvas = (save = true) => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (save) saveState();
    setRedoStack([]);
  };

  return (
    <div style={{ textAlign: "center", padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ marginBottom: "20px" }}>🖌️ Whiteboard Pro</h1>

      <div style={{
        display: "inline-block",
        padding: "20px",
        borderRadius: "15px",
        background: "#f5f5f5",
        boxShadow: "0 5px 15px rgba(0,0,0,0.2)"
      }}>
        <canvas
          ref={canvasRef}
          style={{
            border: "2px solid #333",
            borderRadius: "10px",
            cursor: "crosshair",
            background: "#ffffff"
          }}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
        />

        {/* Controls */}
        <div style={{ marginTop: "15px" }}>
          {/* Tools */}
          {TOOLS.map((t) => (
            <button
              key={t}
              onClick={() => setTool(t)}
              style={{
                margin: "2px",
                padding: "5px 10px",
                background: t === tool ? "#0D6EFD" : "#6C757D",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer"
              }}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}

          {/* Text input */}
          {tool === "text" && (
            <input
              type="text"
              placeholder="Type here"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              style={{ marginLeft: "10px", padding: "5px", borderRadius: "5px" }}
            />
          )}

          {/* Color palette */}
          <div style={{ marginTop: "10px", marginBottom: "10px" }}>
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{
                  background: c,
                  width: "30px",
                  height: "30px",
                  borderRadius: "50%",
                  margin: "2px",
                  border: c === color ? "3px solid #333" : "1px solid #ccc",
                  cursor: "pointer"
                }}
              />
            ))}
          </div>

          {/* Brush size */}
          <label>
            Brush Size: {brushSize}px
            <input
              type="range"
              min="1"
              max="50"
              value={brushSize}
              onChange={(e) => setBrushSize(e.target.value)}
              style={{ marginLeft: "10px" }}
            />
          </label>

          {/* Undo / Redo / Clear */}
          <button onClick={handleUndo} style={{ marginLeft: "10px", padding: "5px 10px", background: "#6C757D", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>Undo</button>
          <button onClick={handleRedo} style={{ marginLeft: "10px", padding: "5px 10px", background: "#0D6EFD", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>Redo</button>
          <button onClick={() => clearCanvas(true)} style={{ marginLeft: "10px", padding: "5px 15px", background: "#FF4B5C", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>Clear</button>
        </div>
      </div>
    </div>
  );
};

export default Whiteboard;