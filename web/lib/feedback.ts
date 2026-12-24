export const KINDS = [
  { id: "trouble", name: "불편해요", hint: "예: 장보기에서 글자가 잘려 보여요" },
  { id: "wish", name: "있으면 좋겠어요", hint: "예: 메뉴를 직접 넣고 싶어요" },
  { id: "menu", name: "메뉴·칼로리가 달라요", hint: "예: 두부 채소죽에 들어가는 재료가 달라요" },
  { id: "etc", name: "그 밖에", hint: "하고 싶은 말을 적어 주세요" },
] as const;
export type Kind = (typeof KINDS)[number]["id"];
export type Feedback = { id: number; kind: Kind; body: string; done: boolean; created_at: string };
export type Stats = { people: number; today: number; week: number; month: number; health: number; unread: number; days: { day: string; n: number }[] };
export const kindName = (id: string) => KINDS.find((k) => k.id === id)?.name ?? "그 밖에";
export const MAX_BODY = 500;
