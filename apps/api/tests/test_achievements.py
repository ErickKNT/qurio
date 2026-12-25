from unittest.mock import AsyncMock, MagicMock, patch
import pytest

from app.modules.achievements.service import (
    ACHIEVEMENTS_CATALOG_MAP,
    compute_eligible_achievement_ids,
    sync_and_unlock_achievements,
)


def _uuid(num: int) -> str:
    return f"e0000000-0000-0000-0000-0000000000{num:02d}"


def test_catalog_has_all_14_achievements():
    assert len(ACHIEVEMENTS_CATALOG_MAP) == 14


def test_new_user_has_no_eligible_achievements():
    eligible = compute_eligible_achievement_ids(
        completed_exercise_ids=set(),
        total_attempts_count=0,
        max_streak_days=0,
        best_execution_time_ms=None,
    )
    assert eligible == []


def test_first_query_unlocks_on_first_attempt():
    eligible = compute_eligible_achievement_ids(
        completed_exercise_ids=set(),
        total_attempts_count=1,
        max_streak_days=0,
        best_execution_time_ms=None,
    )
    assert eligible == ["first-query"]


def test_canonical_exercise_ids_unlock_skill_achievements_without_false_positives():
    # 0025 pertenece a M03 (ORDER BY), NO debe desbloquear join-apprentice
    order_only = compute_eligible_achievement_ids(
        completed_exercise_ids={_uuid(25)},
        total_attempts_count=1,
        max_streak_days=0,
        best_execution_time_ms=12.0,
    )
    assert "join-apprentice" not in order_only
    assert "speed-runner" not in order_only

    # Un ejercicio representativo de cada logro de habilidad
    all_skills = compute_eligible_achievement_ids(
        completed_exercise_ids={
            _uuid(5),   # join-apprentice
            _uuid(77),  # null-detective
            _uuid(7),   # window-wizard
            _uuid(17),  # cte-architect
            _uuid(61),  # dml-operator
            _uuid(69),  # ddl-designer
            _uuid(73),  # index-tuner
        },
        total_attempts_count=7,
        max_streak_days=0,
        best_execution_time_ms=4.5,
    )
    assert set(all_skills) == {
        "first-query",
        "join-apprentice",
        "null-detective",
        "window-wizard",
        "cte-architect",
        "dml-operator",
        "ddl-designer",
        "index-tuner",
        "speed-runner",
    }


def test_streaks_and_speed_runner_boundaries():
    # speed-runner requiere al menos 1 ejercicio completado y tiempo <= 5.0 ms
    assert "speed-runner" not in compute_eligible_achievement_ids(
        completed_exercise_ids=set(),
        total_attempts_count=1,
        max_streak_days=0,
        best_execution_time_ms=2.0,
    )
    assert "speed-runner" not in compute_eligible_achievement_ids(
        completed_exercise_ids={_uuid(1)},
        total_attempts_count=1,
        max_streak_days=0,
        best_execution_time_ms=5.1,
    )
    assert "speed-runner" in compute_eligible_achievement_ids(
        completed_exercise_ids={_uuid(1)},
        total_attempts_count=1,
        max_streak_days=0,
        best_execution_time_ms=5.0,
    )

    streak_2 = compute_eligible_achievement_ids(set(), 1, max_streak_days=2, best_execution_time_ms=None)
    assert "streak-3" not in streak_2

    streak_7 = compute_eligible_achievement_ids(set(), 1, max_streak_days=7, best_execution_time_ms=None)
    assert "streak-3" in streak_7
    assert "streak-7" in streak_7


def test_progress_thresholds_22_44_88():
    e21 = compute_eligible_achievement_ids({f"ex-{i}" for i in range(21)}, 21, 0, None)
    assert "quarter-master" not in e21

    e22 = compute_eligible_achievement_ids({f"ex-{i}" for i in range(22)}, 22, 0, None)
    assert "quarter-master" in e22
    assert "halfway-engineer" not in e22

    e44 = compute_eligible_achievement_ids({f"ex-{i}" for i in range(44)}, 44, 0, None)
    assert "halfway-engineer" in e44
    assert "master-sql" not in e44

    e80 = compute_eligible_achievement_ids({f"ex-{i}" for i in range(80)}, 80, 0, None)
    assert "master-sql" not in e80

    e88 = compute_eligible_achievement_ids({f"ex-{i}" for i in range(88)}, 88, 0, None)
    assert "master-sql" in e88


def test_new_curriculum_v2_exercises_unlock_expected_badges():
    assert "null-detective" in compute_eligible_achievement_ids({_uuid(81)}, 1, 0, None)
    assert "null-detective" in compute_eligible_achievement_ids({_uuid(86)}, 1, 0, None)
    assert "cte-architect" in compute_eligible_achievement_ids({_uuid(83)}, 1, 0, None)
    cte_and_win = compute_eligible_achievement_ids({_uuid(87)}, 1, 0, None)
    assert "cte-architect" in cte_and_win
    assert "window-wizard" in cte_and_win
    assert "window-wizard" in compute_eligible_achievement_ids({_uuid(84)}, 1, 0, None)
    assert "index-tuner" in compute_eligible_achievement_ids({_uuid(88)}, 1, 0, None)


@pytest.mark.asyncio
async def test_sync_returns_empty_when_service_role_missing():
    with patch("app.modules.achievements.service.settings") as mock_settings:
        mock_settings.SUPABASE_SERVICE_ROLE_KEY = ""
        mock_settings.SUPABASE_URL = "https://example.supabase.co"
        result = await sync_and_unlock_achievements(user_id="user-1", latest_exercise_id=_uuid(5), latest_passed=True)
    assert result == []


@pytest.mark.asyncio
async def test_sync_inserts_only_new_achievements():
    existing_resp = MagicMock(status_code=200)
    existing_resp.json.return_value = [{"achievement_id": "first-query"}]

    passed_resp = MagicMock(status_code=200)
    passed_resp.json.return_value = [{"exercise_id": _uuid(5), "execution_time_ms": 3.2}]

    count_resp = MagicMock(status_code=200, headers={"Content-Range": "0-0/1"})
    count_resp.json.return_value = [{"id": "a1"}]

    profile_resp = MagicMock(status_code=200)
    profile_resp.json.return_value = [{"max_streak_days": 1, "current_streak_days": 1}]

    insert_resp = MagicMock(status_code=201)
    insert_resp.json.return_value = [
        {"achievement_id": "join-apprentice", "unlocked_at": "2026-12-22T18:00:00+00:00"},
        {"achievement_id": "speed-runner", "unlocked_at": "2026-12-22T18:00:00+00:00"},
    ]

    mock_client = AsyncMock()
    mock_client.get.side_effect = [existing_resp, passed_resp, count_resp, profile_resp]
    mock_client.post.return_value = insert_resp
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = False

    with (
        patch("app.modules.achievements.service.settings") as mock_settings,
        patch("app.modules.achievements.service.httpx.AsyncClient", return_value=mock_client),
    ):
        mock_settings.SUPABASE_SERVICE_ROLE_KEY = "test-service-key"
        mock_settings.SUPABASE_URL = "https://example.supabase.co"
        unlocked = await sync_and_unlock_achievements(
            user_id="user-1",
            latest_exercise_id=_uuid(5),
            latest_execution_time_ms=3.2,
            latest_passed=True,
        )

    assert [a.id for a in unlocked] == ["join-apprentice", "speed-runner"]
    post_call = mock_client.post.call_args
    posted_ids = {row["achievement_id"] for row in post_call.kwargs["json"]}
    assert posted_ids == {"join-apprentice", "speed-runner"}
    assert "first-query" not in posted_ids


@pytest.mark.asyncio
async def test_sync_handles_http_failure_gracefully():
    mock_client = AsyncMock()
    mock_client.get.side_effect = RuntimeError("network down")
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = False

    with (
        patch("app.modules.achievements.service.settings") as mock_settings,
        patch("app.modules.achievements.service.httpx.AsyncClient", return_value=mock_client),
    ):
        mock_settings.SUPABASE_SERVICE_ROLE_KEY = "test-service-key"
        mock_settings.SUPABASE_URL = "https://example.supabase.co"
        unlocked = await sync_and_unlock_achievements(
            user_id="user-1",
            latest_exercise_id=_uuid(5),
            latest_execution_time_ms=3.2,
            latest_passed=True,
        )

    assert unlocked == []
