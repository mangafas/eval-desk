{question, answer} → {question, revision, status: correct|partial|incorrect|abstained|invalid, points, possible, fields:{<name>: correct|incorrect|missing}}. Offline, no model.
Grade a structured answer offline. Read questions for the format.
Each field earns one point. Names and IDs are exact. Round USD to cents, ties away from zero. A map needs exactly the expected names and amounts, in any order.
Missing or null fields earn zero. A null answer or all fields missing means abstained. Wrong field values count as incorrect. Extra fields or a non-object answer other than null invalidate the submission and earn zero. An unknown question or omitted answer is an ask error.
