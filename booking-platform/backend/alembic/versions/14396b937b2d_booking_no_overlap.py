"""Ochrona przed podwójnymi rezerwacjami: rozszerzenie btree_gist + ograniczenie EXCLUDE.

Revision ID: 14396b937b2d
Revises: 14396b937b2c
Create Date: 2026-12-28 19:25:00
"""
from typing import Sequence, Union

from alembic import op

revision: str = "14396b937b2d"
down_revision: Union[str, None] = "14396b937b2c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        # SQLite (testy/lokalny dev) nie wspiera EXCLUDE; ochronę zapewnia logika serwisu.
        return
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    # Nakładające się rezerwacje tego samego pracownika (poza anulowanymi) są niemożliwe.
    op.execute(
        """
        ALTER TABLE bookings
        ADD CONSTRAINT bookings_no_overlap
        EXCLUDE USING gist (
            employee_id WITH =,
            tstzrange(start_at, end_at, '[)') WITH &&
        )
        WHERE (status IN ('PENDING', 'CONFIRMED', 'COMPLETED'))
        """
    )
    # Indeks pomocniczy do szybkiego wyszukiwania dostępnych terminów.
    op.execute("CREATE INDEX IF NOT EXISTS ix_bookings_employee_range ON bookings (employee_id, start_at, end_at)")


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return
    op.execute("ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_no_overlap")
    op.execute("DROP INDEX IF EXISTS ix_bookings_employee_range")
