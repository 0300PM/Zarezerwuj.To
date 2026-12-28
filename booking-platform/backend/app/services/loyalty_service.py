from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.engagement import LoyaltyAccount, LoyaltyTransaction

TIERS = {"bronze": 0, "silver": 500, "gold": 1500}


class LoyaltyService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_account(self, user_id: uuid.UUID) -> LoyaltyAccount:
        acc = (await self.db.execute(select(LoyaltyAccount).where(LoyaltyAccount.user_id == user_id))).scalar_one_or_none()
        if not acc:
            acc = LoyaltyAccount(user_id=user_id, points=0, tier="bronze", visits_count=0)
            self.db.add(acc)
            await self.db.flush()
        return acc

    async def register_visit(self, user_id: uuid.UUID, booking_id: uuid.UUID, amount: Decimal) -> LoyaltyAccount:
        acc = await self.get_account(user_id)
        points = int(amount // 10)  # 1 punkt za każde 10 zł
        acc.points += points
        acc.visits_count += 1
        if acc.points >= TIERS["gold"]:
            acc.tier = "gold"
        elif acc.points >= TIERS["silver"]:
            acc.tier = "silver"
        else:
            acc.tier = "bronze"
        self.db.add(
            LoyaltyTransaction(account_id=acc.id, points=points, reason="Wizyta w salonie", booking_id=booking_id)
        )
        return acc

    @staticmethod
    def next_tier_points(points: int) -> int:
        for threshold in sorted(TIERS.values()):
            if points < threshold:
                return threshold
        return TIERS["gold"]
