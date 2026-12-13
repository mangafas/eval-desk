{where?, omit?, sort?, offset?, limit?} → {status, total, rows:[{id, line, sha256, record}], nextOffset}. E.g. {where:{correct:false}} or {sort:"-wall_ms"}; limit 5, max 50.
Original attempt records with id, line and SHA-256.
Filter by exact field values. Lists select any member. Omit matching records with omit. Ascending sort by default, prefix with - to reverse. Offset starts at 0. Read only. Use observation {id} to inspect Pi evidence.
