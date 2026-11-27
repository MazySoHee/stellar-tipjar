import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CBXG43PAQK7V2B2VNELIG24CNMIBQI5HCAFAB7E73MITNQK7C4B5BMD7",
  }
} as const


export interface TipRecord {
  amount: i128;
  message: string;
  sender: string;
  timestamp: u64;
}

export interface Client {
  /**
   * Construct and simulate a get_tips transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Membaca seluruh daftar pesan dukungan (Read-Only, gratis tanpa gas fee).
   */
  get_tips: (options?: MethodOptions) => Promise<AssembledTransaction<Array<TipRecord>>>

  /**
   * Construct and simulate a send_tip transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Mengirim dukungan XLM (native token) ke kreator sekaligus mencatat pesan on-chain.
   */
  send_tip: ({sender, creator, token_address, amount, message}: {sender: string, creator: string, token_address: string, amount: i128, message: string}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a get_total transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Membaca total XLM (dalam stroops, 1 XLM = 10_000_000 stroops) yang terkumpul.
   */
  get_total: (options?: MethodOptions) => Promise<AssembledTransaction<i128>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAACVRpcFJlY29yZAAAAAAAAAQAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAHbWVzc2FnZQAAAAAQAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAACXRpbWVzdGFtcAAAAAAAAAY=",
        "AAAAAAAAAEhNZW1iYWNhIHNlbHVydWggZGFmdGFyIHBlc2FuIGR1a3VuZ2FuIChSZWFkLU9ubHksIGdyYXRpcyB0YW5wYSBnYXMgZmVlKS4AAAAIZ2V0X3RpcHMAAAAAAAAAAQAAA+oAAAfQAAAACVRpcFJlY29yZAAAAA==",
        "AAAAAAAAAFJNZW5naXJpbSBkdWt1bmdhbiBYTE0gKG5hdGl2ZSB0b2tlbikga2Uga3JlYXRvciBzZWthbGlndXMgbWVuY2F0YXQgcGVzYW4gb24tY2hhaW4uAAAAAAAIc2VuZF90aXAAAAAFAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAANdG9rZW5fYWRkcmVzcwAAAAAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAHbWVzc2FnZQAAAAAQAAAAAQAAAAQ=",
        "AAAAAAAAAE1NZW1iYWNhIHRvdGFsIFhMTSAoZGFsYW0gc3Ryb29wcywgMSBYTE0gPSAxMF8wMDBfMDAwIHN0cm9vcHMpIHlhbmcgdGVya3VtcHVsLgAAAAAAAAlnZXRfdG90YWwAAAAAAAAAAAAAAQAAAAs=" ]),
      options
    )
  }
  public readonly fromJSON = {
    get_tips: this.txFromJSON<Array<TipRecord>>,
        send_tip: this.txFromJSON<u32>,
        get_total: this.txFromJSON<i128>
  }
}