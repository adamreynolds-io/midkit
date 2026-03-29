import type * as __compactRuntime from '@midnight-ntwrk/compact-runtime';

export type Witnesses<PS> = {
}

export type ImpureCircuits<PS> = {
  mintUnshieldedToSelfTest(context: __compactRuntime.CircuitContext<PS>,
                           domainSep_0: Uint8Array,
                           amount_0: bigint): __compactRuntime.CircuitResults<PS, Uint8Array>;
  mintUnshieldedToUserTest(context: __compactRuntime.CircuitContext<PS>,
                           domainSep_0: Uint8Array,
                           address_bytes_0: Uint8Array,
                           amount_0: bigint): __compactRuntime.CircuitResults<PS, Uint8Array>;
  sendUnshieldedToUser(context: __compactRuntime.CircuitContext<PS>,
                       color_0: Uint8Array,
                       address_bytes_0: Uint8Array,
                       amount_0: bigint): __compactRuntime.CircuitResults<PS, []>;
  mintShieldedToSelfTest(context: __compactRuntime.CircuitContext<PS>,
                         domainSep_0: Uint8Array,
                         amount_0: bigint): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                  color: Uint8Array,
                                                                                  value: bigint
                                                                                }>;
  mintShieldedToUserTest(context: __compactRuntime.CircuitContext<PS>,
                         domainSep_0: Uint8Array,
                         amount_0: bigint,
                         user_key_0: { bytes: Uint8Array }): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                                   color: Uint8Array,
                                                                                                   value: bigint
                                                                                                 }>;
  receiveShieldedTest(context: __compactRuntime.CircuitContext<PS>,
                      coin_0: { nonce: Uint8Array,
                                color: Uint8Array,
                                value: bigint
                              }): __compactRuntime.CircuitResults<PS, []>;
  mintAndSendImmediate(context: __compactRuntime.CircuitContext<PS>,
                       domainSep_0: Uint8Array,
                       mint_amount_0: bigint,
                       send_amount_0: bigint,
                       user_key_0: { bytes: Uint8Array }): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                                 color: Uint8Array,
                                                                                                 value: bigint
                                                                                               }>;
}

export type PureCircuits = {
}

export type Circuits<PS> = {
  mintUnshieldedToSelfTest(context: __compactRuntime.CircuitContext<PS>,
                           domainSep_0: Uint8Array,
                           amount_0: bigint): __compactRuntime.CircuitResults<PS, Uint8Array>;
  mintUnshieldedToUserTest(context: __compactRuntime.CircuitContext<PS>,
                           domainSep_0: Uint8Array,
                           address_bytes_0: Uint8Array,
                           amount_0: bigint): __compactRuntime.CircuitResults<PS, Uint8Array>;
  sendUnshieldedToUser(context: __compactRuntime.CircuitContext<PS>,
                       color_0: Uint8Array,
                       address_bytes_0: Uint8Array,
                       amount_0: bigint): __compactRuntime.CircuitResults<PS, []>;
  mintShieldedToSelfTest(context: __compactRuntime.CircuitContext<PS>,
                         domainSep_0: Uint8Array,
                         amount_0: bigint): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                  color: Uint8Array,
                                                                                  value: bigint
                                                                                }>;
  mintShieldedToUserTest(context: __compactRuntime.CircuitContext<PS>,
                         domainSep_0: Uint8Array,
                         amount_0: bigint,
                         user_key_0: { bytes: Uint8Array }): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                                   color: Uint8Array,
                                                                                                   value: bigint
                                                                                                 }>;
  receiveShieldedTest(context: __compactRuntime.CircuitContext<PS>,
                      coin_0: { nonce: Uint8Array,
                                color: Uint8Array,
                                value: bigint
                              }): __compactRuntime.CircuitResults<PS, []>;
  mintAndSendImmediate(context: __compactRuntime.CircuitContext<PS>,
                       domainSep_0: Uint8Array,
                       mint_amount_0: bigint,
                       send_amount_0: bigint,
                       user_key_0: { bytes: Uint8Array }): __compactRuntime.CircuitResults<PS, { nonce: Uint8Array,
                                                                                                 color: Uint8Array,
                                                                                                 value: bigint
                                                                                               }>;
}

export type Ledger = {
}

export type ContractReferenceLocations = any;

export declare const contractReferenceLocations : ContractReferenceLocations;

export declare class Contract<PS = any, W extends Witnesses<PS> = Witnesses<PS>> {
  witnesses: W;
  circuits: Circuits<PS>;
  impureCircuits: ImpureCircuits<PS>;
  constructor(witnesses: W);
  initialState(context: __compactRuntime.ConstructorContext<PS>): __compactRuntime.ConstructorResult<PS>;
}

export declare function ledger(state: __compactRuntime.StateValue | __compactRuntime.ChargedState): Ledger;
export declare const pureCircuits: PureCircuits;
