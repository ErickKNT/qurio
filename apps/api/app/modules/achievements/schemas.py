from pydantic import BaseModel


class UnlockedAchievementDTO(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    category: str
    xp_reward: int
    unlocked_at: str
