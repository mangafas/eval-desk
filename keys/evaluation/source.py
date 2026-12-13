import json
from hashlib import sha256
from pathlib import Path


def evaluation(arc):
    raw = Path(f"{arc}.json").read_bytes()
    spec = json.loads(raw)
    report = dict(id=arc, revision=sha256(raw).hexdigest(), goal=spec["goal"],
                  subject=spec["subject"], snapshot=spec["snapshot"],
                  questions=list(spec["questions"]), scoring=spec["scoring"])
    # A check condition without commits is open: the caller supplies its pair at run time.
    driver = spec.get("driver")
    opened = [name for name, c in spec.get("conditions", {}).items()
              if c.get("driver", driver) == "check" and "deskCommit" not in c and "coreCommit" not in c]
    if opened:
        report["candidate"] = dict(
            conditions=opened,
            pair=["deskCommit", "coreCommit"],
            set=("The run grant supplies the pair; the definition never freezes it. Ask evaluationRun with "
                 "{view:\"schedule\", pair:{deskCommit, coreCommit}} (full hex commits) for its slots, named "
                 "<condition>@<desk12>+<core12>, then run them: bin/arc run " + arc +
                 " <ids> --desk-commit <ref> --core-commit <ref>. The CLI resolves each ref in this eval-desk "
                 "and the arc-object beside it. trials/platform/run.mjs <desk-ref> <core-ref> does both for "
                 "baseline and the pair."))
    return report
