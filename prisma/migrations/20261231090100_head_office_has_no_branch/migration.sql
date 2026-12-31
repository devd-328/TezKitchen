-- Head office looks after every branch, so it belongs to none. Everyone else must have one.
-- On its own, because PostgreSQL can't use a new role in the same transaction that adds it.
ALTER TABLE "User" ADD CONSTRAINT "User_only_head_office_has_no_branch"
  CHECK (("role" = 'HEAD_OFFICE') = ("branchId" IS NULL));
