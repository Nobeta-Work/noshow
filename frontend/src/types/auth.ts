export interface CurrentAdmin {
  id: number
  username: string
  displayName: string
}

export interface LoginPayload {
  username: string
  password: string
}
