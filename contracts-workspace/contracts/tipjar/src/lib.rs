#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token, vec, Address, Env, String,
    Symbol, Vec,
};

const TIPS_KEY: Symbol = symbol_short!("TIPS");
const TOTAL_KEY: Symbol = symbol_short!("TOTAL");

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TipRecord {
    pub sender: Address,
    pub amount: i128,
    pub message: String,
    pub timestamp: u64,
}

#[contract]
pub struct TipJarContract;

#[contractimpl]
impl TipJarContract {
    /// Mengirim dukungan XLM (native token) ke kreator sekaligus mencatat pesan on-chain.
    pub fn send_tip(
        env: Env,
        sender: Address,
        creator: Address,
        token_address: Address,
        amount: i128,
        message: String,
    ) -> u32 {
        // 1. Wajibkan tanda tangan digital dari pengirim
        sender.require_auth();

        if amount <= 0 {
            panic!("Jumlah dukungan harus lebih dari 0");
        }

        // 2. Transfer XLM (SAC native token) langsung dari sender ke creator
        let token_client = token::Client::new(&env, &token_address);
        token_client.transfer(&sender, &creator, &amount);

        // 3. Simpan riwayat pesan ke storage kontrak
        let mut tips: Vec<TipRecord> = env
            .storage()
            .instance()
            .get(&TIPS_KEY)
            .unwrap_or_else(|| vec![&env]);

        let record = TipRecord {
            sender,
            amount,
            message,
            timestamp: env.ledger().timestamp(),
        };
        tips.push_back(record);

        // 4. Perbarui total akumulasi dukungan
        let total: i128 = env.storage().instance().get(&TOTAL_KEY).unwrap_or(0);
        let new_total = total + amount;

        env.storage().instance().set(&TIPS_KEY, &tips);
        env.storage().instance().set(&TOTAL_KEY, &new_total);
        env.storage().instance().extend_ttl(100, 200);

        tips.len()
    }

    /// Membaca seluruh daftar pesan dukungan (Read-Only, gratis tanpa gas fee).
    pub fn get_tips(env: Env) -> Vec<TipRecord> {
        env.storage()
            .instance()
            .get(&TIPS_KEY)
            .unwrap_or_else(|| vec![&env])
    }

    /// Membaca total XLM (dalam stroops, 1 XLM = 10_000_000 stroops) yang terkumpul.
    pub fn get_total(env: Env) -> i128 {
        env.storage().instance().get(&TOTAL_KEY).unwrap_or(0)
    }
}