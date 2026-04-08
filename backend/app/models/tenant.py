from dataclasses import dataclass
from typing import Set
from uuid import UUID


@dataclass(frozen=True)
class TenantContext:
    user_id: str
    company_id: UUID
    role_name: str
    permissions: Set[str]
