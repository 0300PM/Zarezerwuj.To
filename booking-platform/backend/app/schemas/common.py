from typing import Generic, List, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class Message(BaseModel):
    detail: str
    code: str = "ok"


class Paginated(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int = 1
    size: int = 20
    pages: int = 1


class PageParams(BaseModel):
    page: int = Field(1, ge=1)
    size: int = Field(20, ge=1, le=100)
