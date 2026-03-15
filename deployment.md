# WorkspaceAgent: Semester Project Demo Guide

This guide focuses on the **Tunneling Method**, allowing you to demonstrate the full system (including remote collaboration) directly from your PC without needing a paid cloud provider.

## 1. Architecture for Demo Day
For the demo, your machine will act as the "Signal Provider" and "Host Agent."

*   **Signaling Server**: Runs on your laptop (`localhost:5000`).
*   **Electron Agent**: Runs on your laptop (shares your screen).
*   **Web Client**: Open in a browser on your laptop or a friend's device.
*   **Database**: MongoDB Atlas (Free Tier) — easiest for persistence.

## 2. The Tunneling Setup (Remote Access)
To let friends join your session from their own devices, we use a tunnel to make your local signaling server public.

### Step 1: Start the Signaling Server
```powershell
# In the project root
npm run dev
```
The server is now live at `http://localhost:5000`.

### Step 2: Open the Tunnel (ngrok)
Download and run **ngrok**:
```bash
ngrok http 5000
```
This will give you a **Forwarding URL** like `https://abc-123.ngrok-free.app`. **This is your permanent demo link.**

### Step 3: Configure the Clients
Update your `.env` files (both for the Web Client and Electron Agent) to use this ngrok URL:
```env
# Change from localhost to ngrok
SERVER_URL=https://abc-123.ngrok-free.app
```

## 3. Demo Flow Checklist
1.  **Launch Database**: Ensure your MongoDB Atlas cluster is active.
2.  **Start Server**: Run the signaling server and the ngrok tunnel.
3.  **Start Agent**: Launch the Electron app on your PC. It will connect to ngrok and provide a "Host Key."
4.  **Connect Viewer**: Open the Web Client on a different laptop or phone. Enter the "Host Key."
5.  **Collaborate**: Verify you can see the screen and interact in real-time.

## 4. Why Tunneling? (Project Defense Rationale)
*   **Cost**: $0 total cost.
*   **Performance**: Low latency because traffic goes through a direct tunnel.
*   **Privacy**: The tunnel only exists while you are demoing; it’s not permanently "on" the public web.
*   **Control**: You have full access to server logs and database state on your own machine.

---

> [!TIP]
> **Alternative to ngrok**: If ngrok limits your bandwidth, use **Cloudflare Tunnel (zrok)**. It is open-source, faster, and has no data limits for free users.
