export type MoveType =
  | "placement"
  | "pass"
  | "resignation"
  | "dead-stone-proposal"
  | "acceptance"
  | "dispute";

export type Color = "black" | "white";

export interface RecordedMove {
  type: MoveType;
  moveNumber: number;
  color: Color;
}

export interface GameRecord {
  gameId: string;
  moves: RecordedMove[];
}

const KIND_OF_MOVE: Record<MoveType, string> = {
  placement: "gameplay:Placement",
  pass: "gameplay:Pass",
  resignation: "gameplay:Resignation",
  "dead-stone-proposal": "gameplay:DeadStoneProposal",
  acceptance: "gameplay:Acceptance",
  dispute: "gameplay:Dispute",
};

const COLOR: Record<Color, string> = {
  black: "gameplay:Black",
  white: "gameplay:White",
};

export function moveIdentifier(gameId: string, moveNumber: number) {
  return `urn:uuid:${gameId}#move-${moveNumber}`;
}

export function writeGameRecordAsTurtle({ gameId, moves }: GameRecord) {
  const statements = moves.map((move, index) => {
    const previousMove = moves[index - 1];
    const follows = previousMove
      ? `gameplay:follows <${moveIdentifier(gameId, previousMove.moveNumber)}> ;`
      : "";
    return `<${moveIdentifier(gameId, move.moveNumber)}> a ${KIND_OF_MOVE[move.type]} ;
      ${follows}
      gameplay:color ${COLOR[move.color]} .`;
  });
  return [
    "@prefix gameplay: <https://go.swille.site/domain/gameplay#> .",
    ...statements,
  ].join("\n");
}
