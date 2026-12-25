import type { WorksheetExercise } from "../../../shared/worksheet-contract.ts";
import { isRecord } from "../../../shared/worksheet-exercises.ts";
import type { Answer } from "../../models/forms";
import { Crossword } from "./exercises/Crossword";
import { FillBlanks } from "./exercises/FillBlanks";
import { MatchColumns } from "./exercises/MatchColumns";
import { SentenceOrder } from "./exercises/SentenceOrder";
import { WordSearch } from "./exercises/WordSearch";

type Props = { exercise: WorksheetExercise; value?: Answer; update: (value: Answer) => void; readOnly?: boolean };

export function ExerciseInput({ exercise, value, update, readOnly }: Props) {
  const answers = isRecord(value) ? (value as Record<string, string>) : {};
  const items = Array.isArray(value) ? value : [];
  switch (exercise.kind) {
    case "word_search":
      return <WordSearch exercise={exercise} selections={items} update={update} readOnly={readOnly} />;
    case "crossword":
      return <Crossword exercise={exercise} answers={answers} update={update} readOnly={readOnly} />;
    case "fill_blanks":
      return <FillBlanks exercise={exercise} answers={answers} update={update} readOnly={readOnly} />;
    case "match_columns":
      return <MatchColumns exercise={exercise} answers={answers} update={update} readOnly={readOnly} />;
    case "sentence_order":
      return <SentenceOrder exercise={exercise} order={items} update={update} readOnly={readOnly} />;
  }
}
