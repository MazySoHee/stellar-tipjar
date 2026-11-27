import { useState, useEffect } from "react";
import {
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import * as TipJarClient from "./contracts/index.ts";

// Alamat SAC Native XLM di Stellar Testnet (standar resmi)
const NATIVE_XLM_TESTNET =
  "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

// Ganti dengan Public Key (G...) akun adam-testnet kamu sebagai penerima tip
// (Cek via: stellar keys address adam-testnet)
const CREATOR_ADDRESS = "GCF7JOP7KGFDUWOFIEMBMVZZ5P7BDLAIDKQOEFVGS3NE3NENVXQV6USP";

const RPC_URL = "https://soroban-testnet.stellar.org";

export default function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [amountXlm, setAmountXlm] = useState("5");
  const [message, setMessage] = useState("");
  const [tips, setTips] = useState([]);
  const [totalXlm, setTotalXlm] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Client read-only untuk membaca data papan dukungan tanpa login dompet
  const getReadClient = () =>
    new TipJarClient.Client({
      ...TipJarClient.networks.testnet,
      rpcUrl: RPC_URL,
    });

  const loadBoardData = async () => {
    try {
      const client = getReadClient();
      const [tipsRes, totalRes] = await Promise.all([
        client.get_tips(),
        client.get_total(),
      ]);
      setTips([...(tipsRes.result || [])].reverse());
      setTotalXlm(Number(totalRes.result || 0) / 10_000_000);
    } catch (err) {
      console.error("Gagal memuat data kontrak:", err);
    }
  };

  useEffect(() => {
    loadBoardData();
  }, []);

  const handleConnect = async () => {
    setStatusMsg("");
    try {
      const check = await isConnected();
      if (!check.isConnected) {
        setStatusMsg("Ekstensi Freighter Wallet belum terpasang.");
        return;
      }
      const access = await requestAccess();
      if (access.error) {
        setStatusMsg(access.error);
        return;
      }
      setWalletAddress(access.address);
    } catch (err) {
      setStatusMsg(err?.message || "Gagal menghubungkan Freighter.");
    }
  };

  const handleSendTip = async (e) => {
    e.preventDefault();
    if (!walletAddress) {
      setStatusMsg("Hubungkan dompet Freighter terlebih dahulu!");
      return;
    }
    if (!message.trim()) {
      setStatusMsg("Tulis pesan dukungan singkat terlebih dahulu.");
      return;
    }

    setLoading(true);
    setStatusMsg("Menyiapkan transaksi Soroban...");

    try {
      const stroops = BigInt(Math.round(parseFloat(amountXlm) * 10_000_000));

      const client = new TipJarClient.Client({
        ...TipJarClient.networks.testnet,
        rpcUrl: RPC_URL,
        publicKey: walletAddress,
        signTransaction: async (xdr) => {
          const signed = await signTransaction(xdr, {
            networkPassphrase: TipJarClient.networks.testnet.networkPassphrase,
          });
          if (signed.error) throw new Error(signed.error);
          return { signedTxXdr: signed.signedTxXdr };
        },
      });

      const tx = await client.send_tip({
        sender: walletAddress,
        creator: CREATOR_ADDRESS.trim(),
        token_address: NATIVE_XLM_TESTNET,
        amount: stroops,
        message: message.trim(),
      });

      setStatusMsg("Konfirmasi transaksi di pop-up Freighter...");
      await tx.signAndSend();

      setMessage("");
      setStatusMsg("Dukungan berhasil terkirim & tercatat on-chain!");
      await loadBoardData();
    } catch (err) {
      console.error(err);
      setStatusMsg(`Gagal: ${err?.message || String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div>
            <span style={styles.badge}>STELLAR SOROBAN TESTNET</span>
            <h1 style={styles.title}>⚡ Stellar TipJar</h1>
            <p style={styles.subtitle}>
              Kirim dukungan XLM instan & tinggalkan pesan permanen di blockchain.
            </p>
          </div>

          {!walletAddress ? (
            <button onClick={handleConnect} className="neo-btn" style={styles.btnPrimary}>
              Connect Freighter
            </button>
          ) : (
            <div style={styles.walletPill}>
              <span style={styles.dot} />
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-6)}
            </div>
          )}
        </header>

        {/* Statistik Total */}
        <div style={styles.statsCard}>
          <div>
            <div style={styles.statsLabel}>TOTAL DUKUNGAN TERKUMPUL</div>
            <div style={styles.statsValue}>{totalXlm.toLocaleString()} XLM</div>
          </div>
          <div style={styles.statsDivider} />
          <div style={{ textAlign: "right" }}>
            <div style={styles.statsLabel}>JUMLAH SUPPORTER</div>
            <div style={styles.statsValue}>{tips.length}</div>
          </div>
        </div>

        {/* Form Kirim Tip */}
        <form onSubmit={handleSendTip} style={styles.card}>
          <h2 style={styles.sectionTitle}>Kirim Dukungan XLM</h2>

          <label style={styles.label}>Pilih Nominal Cepat</label>
          <div style={styles.presetRow}>
            {["2", "5", "10", "25"].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setAmountXlm(val)}
                className="neo-btn"
                style={{
                  ...styles.presetBtn,
                  backgroundColor: amountXlm === val ? "#FFE600" : "#FFFFFF",
                  boxShadow: amountXlm === val ? "3px 3px 0px #111" : "2px 2px 0px #111",
                }}
              >
                {val} XLM
              </button>
            ))}
          </div>

          <label style={styles.label}>Nominal Custom (XLM)</label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={amountXlm}
            onChange={(e) => setAmountXlm(e.target.value)}
            placeholder="Contoh: 5"
            style={styles.input}
            required
          />

          <label style={styles.label}>Pesan On-Chain</label>
          <textarea
            rows="3"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis pesan semangat untuk kreator..."
            style={{ ...styles.input, resize: "vertical" }}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="neo-btn"
            style={{
              ...styles.btnSubmit,
              opacity: loading ? 0.65 : 1,
            }}
          >
            {loading ? "⏳ Memproses di Stellar Testnet..." : `🚀 Kirim ${amountXlm || 0} XLM Sekarang`}
          </button>

          {statusMsg && <div style={styles.statusBox}>{statusMsg}</div>}
        </form>

        {/* Papan Pesan On-Chain */}
        <section style={{ marginTop: "2.25rem" }}>
          <div style={styles.boardHeader}>
            <h2 style={{ ...styles.sectionTitle, margin: 0 }}>
              Papan Dukungan On-Chain
            </h2>
            <span style={styles.countBadge}>{tips.length} Pesan</span>
          </div>

          {tips.length === 0 ? (
            <div style={{ ...styles.card, textAlign: "center", color: "#555" }}>
              Belum ada dukungan tercatat. Jadilah yang pertama!
            </div>
          ) : (
            tips.map((item, idx) => (
              <div key={idx} style={styles.tipItem}>
                <div style={styles.tipHeader}>
                  <span style={styles.senderText}>
                    {item.sender.slice(0, 6)}...{item.sender.slice(-6)}
                  </span>
                  <span style={styles.amountTag}>
                    +{(Number(item.amount) / 10_000_000).toLocaleString()} XLM
                  </span>
                </div>
                <p style={styles.tipMessage}>"{item.message}"</p>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "2.5rem 1.25rem 4rem",
    textAlign: "left",
  },
  container: {
    maxWidth: "660px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem",
    flexWrap: "wrap",
    marginBottom: "1.75rem",
  },
  badge: {
    display: "inline-block",
    backgroundColor: "#111111",
    color: "#FFE600",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "0.06em",
    padding: "5px 10px",
    marginBottom: "8px",
  },
  title: {
    fontSize: "2.4rem",
    fontWeight: "800",
    color: "#111111",
    lineHeight: 1.1,
    margin: 0,
  },
  subtitle: {
    marginTop: "6px",
    fontSize: "15px",
    color: "#333333",
    maxWidth: "420px",
  },
  btnPrimary: {
    backgroundColor: "#FFE600",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "4px 4px 0px #111111",
    padding: "10px 18px",
    fontSize: "14px",
    fontWeight: "800",
    cursor: "pointer",
  },
  walletPill: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#A7F3D0",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "4px 4px 0px #111111",
    padding: "8px 14px",
    fontWeight: "700",
    fontSize: "13px",
  },
  dot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: "#059669",
    border: "2px solid #111111",
  },
  statsCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#C4B5FD",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "6px 6px 0px #111111",
    padding: "1.25rem 1.5rem",
    marginBottom: "1.75rem",
  },
  statsDivider: {
    width: "2px",
    height: "42px",
    backgroundColor: "#111111",
    opacity: 0.2,
  },
  statsLabel: {
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "0.05em",
    color: "#111111",
  },
  statsValue: {
    fontSize: "2rem",
    fontWeight: "800",
    color: "#111111",
    marginTop: "2px",
  },
  card: {
    backgroundColor: "#FFFFFF",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "6px 6px 0px #111111",
    padding: "1.5rem",
  },
  sectionTitle: {
    margin: "0 0 1.25rem",
    fontSize: "1.3rem",
    fontWeight: "800",
    color: "#111111",
  },
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#111111",
    marginBottom: "6px",
  },
  presetRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "0.6rem",
    marginBottom: "1.1rem",
  },
  presetBtn: {
    border: "2.5px solid #111111",
    color: "#111111",
    padding: "10px 6px",
    fontSize: "14px",
    fontWeight: "800",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    backgroundColor: "#FFFDF7",
    color: "#111111",
    border: "2.5px solid #111111",
    padding: "11px 14px",
    fontSize: "15px",
    fontWeight: "500",
    marginBottom: "1.1rem",
    outline: "none",
  },
  btnSubmit: {
    width: "100%",
    backgroundColor: "#34D399",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "4px 4px 0px #111111",
    padding: "14px",
    fontSize: "16px",
    fontWeight: "800",
    cursor: "pointer",
  },
  statusBox: {
    marginTop: "1rem",
    padding: "12px 14px",
    backgroundColor: "#FEF08A",
    color: "#111111",
    border: "2.5px solid #111111",
    fontWeight: "700",
    fontSize: "14px",
  },
  boardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "1rem",
  },
  countBadge: {
    backgroundColor: "#111111",
    color: "#FFFFFF",
    fontSize: "12px",
    fontWeight: "800",
    padding: "4px 10px",
  },
  tipItem: {
    backgroundColor: "#FFFFFF",
    color: "#111111",
    border: "3px solid #111111",
    boxShadow: "4px 4px 0px #111111",
    padding: "1.1rem 1.25rem",
    marginBottom: "0.85rem",
  },
  tipHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "8px",
  },
  senderText: {
    fontWeight: "800",
    fontSize: "14px",
    color: "#111111",
  },
  amountTag: {
    backgroundColor: "#FFE600",
    color: "#111111",
    border: "2px solid #111111",
    padding: "3px 10px",
    fontWeight: "800",
    fontSize: "13px",
  },
  tipMessage: {
    margin: 0,
    fontSize: "15px",
    lineHeight: 1.5,
    color: "#222222",
  },
};