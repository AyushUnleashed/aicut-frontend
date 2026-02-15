export enum EditingLayoutEnum {
  ACTOR_ONLY = 'ACTOR_ONLY',
  TOP_BOTTOM = 'TOP_BOTTOM',
  ASSET_ONLY = 'ASSET_ONLY',
  ASSET_OVER_ACTOR_BOXED = 'ASSET_OVER_ACTOR_BOXED',
}

export enum RetrievalType {
  GENERATE = 'GENERATE',
  SEARCH = 'SEARCH',
  USER_PROVIDED = 'USER_PROVIDED',
}

export enum AssetType {
  IMAGE = 'image',
  VIDEO = 'video',
}

export interface Asset {
  type: AssetType
  url?: string
  asset_url?: string
  local_path?: string
  description?: string
}

export interface TranscriptBlock {
  line_number: number
  words: string[]
  start: number
  end: number
  asset_retrieval_type?: RetrievalType
  asset_retrieval_input?: string
  asset_used?: Asset
  editing_layout_used: EditingLayoutEnum
}

export interface TranscriptWithTools {
  transcript_blocks: TranscriptBlock[]
}
