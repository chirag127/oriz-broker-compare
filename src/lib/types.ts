export interface BrokerFlags {
  zero_amc: boolean
  zero_delivery: boolean
  amc_unverified: boolean
  delivery_unverified: boolean
  mtf_unverified: boolean
}

export interface Broker {
  broker: string
  broker_full: string
  type: 'discount' | 'full-service'
  type_note: string
  account_opening: string
  amc: string
  delivery_brokerage: string
  intraday_brokerage: string
  fno_brokerage: string
  mtf_interest: string
  mtf_leverage: string
  dp_sell: string
  pledge: string
  other_fees: string
  promo_plan: string
  source_url: string
  source_url_full: string
  verified: 'official' | 'unverified' | string
  flags: BrokerFlags
  mtf_low_pct: number | null
}

export interface BrokerData {
  generated: string
  count: number
  note: string
  brokers: Broker[]
}
