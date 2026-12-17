export type TxHistorial = {
  id: string;
  amount: number;
  type: string;
  reason: string;
  createdAt: string;
};

export type RewardsData = {
  tokens: number;
  totalGanado: number;
  totalGastado: number;
  historial: TxHistorial[];
};

export type Canje = {
  titulo: string;
  tokens: number;
  desc: string;
  type: string;
  discount: number;
};

export type ModalState = "idle" | "confirming" | "loading" | "success" | "error" | "ya_activo";
