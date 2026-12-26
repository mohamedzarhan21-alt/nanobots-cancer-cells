"""The B10 permission checklist, one test per line of the brief."""

from __future__ import annotations

from sqlalchemy import select

from app.models import ContentItem, Role, SecurityLog
from tests.conftest import Actor, World, run_payload

ADMIN_URLS = [
    "/api/admin/users",
    "/api/admin/audit",
    "/api/admin/security",
    "/api/admin/doctor-requests",
]


def _medical_draft(actor: Actor, slug: str = "med-1") -> dict[str, object]:
    body = {
        "slug": slug,
        "title_en": "T",
        "title_ar": "ع",
        "body_en": "B",
        "body_ar": "ن",
        "is_medical": True,
    }
    response = actor.post("/api/manage/content", json=body)
    assert response.status_code == 201, response.text
    return response.json()  # type: ignore[no-any-return]


def test_01_visitor_cannot_open_admin_pages(visitor: Actor) -> None:
    for url in ADMIN_URLS:
        assert visitor.get(url).status_code == 401


def test_02_user_cannot_open_admin_pages(user: Actor) -> None:
    for url in ADMIN_URLS:
        assert user.get(url).status_code == 403


def test_03_user_cannot_call_admin_actions(user: Actor, admin: Actor) -> None:
    created = admin.post(
        "/api/manage/content",
        json={"slug": "page", "title_en": "a", "title_ar": "ا", "body_en": "a", "body_ar": "ا"},
    ).json()
    assert user.post("/api/manage/content", json={"slug": "x"}).status_code == 403
    assert (
        user.patch(f"/api/manage/content/{created['id']}", json={"title_en": "hacked"}).status_code
        == 403
    )
    assert user.delete(f"/api/manage/content/{created['id']}").status_code == 403
    assert (
        user.put(f"/api/admin/users/{admin.user_id}/role", json={"role": "user"}).status_code == 403
    )
    assert (
        user.put(
            "/api/admin/settings", json={"site_name": "x", "default_language": "en"}
        ).status_code
        == 403
    )
    assert admin.get("/api/manage/content").json()[0]["title_en"] == "a"


def test_04_user_cannot_read_another_users_result(user: Actor, other_user: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    assert other_user.get(f"/api/runs/{run_id}").status_code == 404
    assert other_user.get("/api/runs").json() == []
    assert other_user.delete(f"/api/runs/{run_id}").status_code == 404
    assert other_user.patch(f"/api/runs/{run_id}", json={"name": "mine"}).status_code == 404


def test_05_visitor_cannot_use_runs_or_simulation(visitor: Actor) -> None:
    assert visitor.get("/api/runs").status_code == 401
    assert visitor.post("/api/runs", json=run_payload()).status_code == 401
    assert (
        visitor.post("/api/simulations/prepare", json={"scenario": "small_tumor"}).status_code
        == 401
    )


def test_06_profile_update_ignores_role_field(user: Actor, visitor: Actor) -> None:
    response = user.patch("/api/profile", json={"name": "New Name", "role": "admin"})
    assert response.status_code == 200
    assert response.json()["role"] == "user"
    assert user.get("/api/admin/users").status_code == 403
    registered = visitor.http.post(
        "/api/auth/register",
        json={
            "email": "r@site.example.com",
            "name": "R",
            "password": "long-enough-pass",
            "role": "admin",
        },
    )
    assert registered.json()["user"]["role"] == "user"


def test_07_disabling_account_ends_open_sessions(admin: Actor, user: Actor) -> None:
    assert user.get("/api/runs").status_code == 200
    assert (
        admin.put(
            f"/api/admin/users/{user.user_id}/status", json={"status": "disabled"}
        ).status_code
        == 200
    )
    assert user.get("/api/runs").status_code == 401
    assert user.login().status_code == 401


def test_08_last_admin_is_protected(admin: Actor, world: World) -> None:
    assert (
        admin.put(f"/api/admin/users/{admin.user_id}/role", json={"role": "user"}).status_code
        == 409
    )
    assert (
        admin.put(
            f"/api/admin/users/{admin.user_id}/status", json={"status": "disabled"}
        ).status_code
        == 409
    )
    password = {"password": "test-password-123"}
    assert admin.post("/api/profile/delete-account", json=password).status_code == 409
    second = world.actor(Role.ADMIN, "second@site.example.com")
    assert (
        second.put(f"/api/admin/users/{admin.user_id}/role", json={"role": "user"}).status_code
        == 200
    )
    assert (
        second.put(f"/api/admin/users/{second.user_id}/role", json={"role": "user"}).status_code
        == 409
    )


def test_09_failed_logins_look_identical(user: Actor, visitor: Actor) -> None:
    wrong = visitor.http.post(
        "/api/auth/login", json={"email": user.email, "password": "wrong-password"}
    )
    unknown = visitor.http.post(
        "/api/auth/login", json={"email": "nobody@site.example.com", "password": "wrong-password"}
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_09b_repeated_failures_are_throttled(user: Actor, visitor: Actor) -> None:
    statuses = [
        visitor.http.post(
            "/api/auth/login", json={"email": user.email, "password": "bad-password"}
        ).status_code
        for _ in range(7)
    ]
    assert statuses[:5] == [401] * 5
    assert statuses[5] == 429


def test_10_doctor_request_is_pending_until_admin_approves(user: Actor, admin: Actor) -> None:
    assert (
        user.post("/api/doctor-requests", json={"note": "Credentials checked offline"}).status_code
        == 201
    )
    assert user.get("/api/auth/me").json()["doctor_request"] == "pending"
    assert user.get("/api/manage/content").status_code == 403
    assert user.get("/api/shared-with-me").status_code == 403
    assert user.post("/api/doctor-requests", json={}).status_code == 409
    request_id = admin.get("/api/admin/doctor-requests?status=pending").json()[0]["id"]
    assert (
        admin.post(
            f"/api/admin/doctor-requests/{request_id}/decision", json={"approve": True}
        ).status_code
        == 200
    )
    assert user.get("/api/manage/content").status_code == 200
    assert user.get("/api/auth/me").json()["user"]["role"] == "doctor"


def test_11_doctor_cannot_use_admin_actions(doctor: Actor) -> None:
    for url in ADMIN_URLS:
        assert doctor.get(url).status_code == 403
    assert (
        doctor.put(
            "/api/admin/settings", json={"site_name": "x", "default_language": "en"}
        ).status_code
        == 403
    )
    assert (
        doctor.put(f"/api/admin/users/{doctor.user_id}/role", json={"role": "admin"}).status_code
        == 403
    )


def test_12_doctor_reads_any_result_but_other_users_cannot(
    doctor: Actor, user: Actor, other_user: Actor
) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    detail = doctor.get(f"/api/runs/{run_id}")
    assert detail.status_code == 200
    assert detail.json()["owner_email"] == user.email
    assert other_user.get(f"/api/runs/{run_id}").status_code == 404
    assert doctor.post(f"/api/runs/{run_id}/comments", json={"body": "ok"}).status_code == 201


def test_13_doctor_cannot_approve_own_edit_or_publish(doctor: Actor, admin: Actor) -> None:
    item = _medical_draft(doctor)
    own_review = doctor.post(f"/api/manage/content/{item['id']}/review", json={"accurate": True})
    assert own_review.status_code == 403
    assert own_review.json()["error"]["code"] == "self_review"
    assert doctor.post(f"/api/manage/content/{item['id']}/publish").status_code == 403
    assert (
        admin.post(f"/api/manage/content/{item['id']}/review", json={"accurate": True}).status_code
        == 403
    )
    assert doctor.post("/api/manage/content", json={"slug": "plain"}).status_code == 403


def test_14_removing_doctor_role_takes_effect_at_once(admin: Actor, doctor: Actor) -> None:
    assert doctor.get("/api/manage/content").status_code == 200
    assert (
        admin.put(f"/api/admin/users/{doctor.user_id}/role", json={"role": "user"}).status_code
        == 200
    )
    assert doctor.get("/api/manage/content").status_code == 403
    assert doctor.get("/api/shared-with-me").status_code == 403


def test_15_medical_content_needs_doctor_approval_to_publish(admin: Actor, doctor: Actor) -> None:
    item = _medical_draft(admin)
    blocked = admin.post(f"/api/manage/content/{item['id']}/publish")
    assert blocked.status_code == 409
    assert blocked.json()["error"]["code"] == "doctor_approval_required"
    assert (
        doctor.post(f"/api/manage/content/{item['id']}/review", json={"accurate": True}).status_code
        == 200
    )
    assert admin.post(f"/api/manage/content/{item['id']}/publish").status_code == 200
    public = admin.http.get(f"/api/content/{item['slug']}")
    assert public.status_code == 200
    admin.patch(f"/api/manage/content/{item['id']}", json={"body_en": "changed"})
    assert admin.http.get(f"/api/content/{item['slug']}").status_code == 404


def test_16_share_list_still_follows_revocation(user: Actor, doctor: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    assert (
        user.post(f"/api/runs/{run_id}/shares", json={"doctor_id": doctor.user_id}).status_code
        == 201
    )
    assert len(doctor.get("/api/shared-with-me").json()) == 1
    assert user.delete(f"/api/runs/{run_id}/shares/{doctor.user_id}").status_code == 204
    assert doctor.get("/api/shared-with-me").json() == []


def test_17_staff_list_shows_owner_accounts_to_doctor_and_admin(
    user: Actor, doctor: Actor, admin: Actor, other_user: Actor, visitor: Actor
) -> None:
    user.post("/api/runs", json=run_payload("Mine"))
    for staff in (doctor, admin):
        rows = staff.get("/api/staff/runs").json()
        assert [row["owner_email"] for row in rows] == [user.email]
        assert rows[0]["owner_name"] == "User"
    assert other_user.get("/api/staff/runs").status_code == 403
    assert visitor.get("/api/staff/runs").status_code == 401


def test_extra_csrf_header_required_for_unsafe_requests(user: Actor) -> None:
    response = user.http.post("/api/runs", json=run_payload())
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "csrf_invalid"


def test_extra_denials_are_written_to_security_log(user: Actor, world: World) -> None:
    user.get("/api/admin/users")
    with world.db() as db:
        events = [row.event for row in db.scalars(select(SecurityLog))]
    assert "access_denied" in events


def test_extra_admin_can_view_but_not_edit_other_results(admin: Actor, user: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    assert admin.get(f"/api/runs/{run_id}").status_code == 200
    assert admin.delete(f"/api/runs/{run_id}").status_code == 404


def test_extra_admin_content_roundtrip(admin: Actor, world: World) -> None:
    created = admin.post(
        "/api/manage/content", json={"slug": "plain-page", "title_en": "A", "body_en": "B"}
    ).json()
    assert admin.post(f"/api/manage/content/{created['id']}/publish").status_code == 422
    admin.patch(f"/api/manage/content/{created['id']}", json={"title_ar": "ا", "body_ar": "ب"})
    assert admin.post(f"/api/manage/content/{created['id']}/publish").status_code == 200
    assert admin.delete(f"/api/manage/content/{created['id']}").status_code == 204
    with world.db() as db:
        assert db.scalar(select(ContentItem).where(ContentItem.slug == "plain-page")) is None


def test_extra_reset_access_flow(admin: Actor, user: Actor, visitor: Actor, world: World) -> None:
    token = admin.post(f"/api/admin/users/{user.user_id}/reset-access").json()["reset_token"]
    assert user.get("/api/runs").status_code == 401
    done = visitor.http.post(
        "/api/auth/reset-password", json={"token": token, "new_password": "brand-new-password"}
    )
    assert done.status_code == 204
    assert (
        visitor.http.post(
            "/api/auth/login", json={"email": user.email, "password": "brand-new-password"}
        ).status_code
        == 200
    )
    again = world.anonymous().http.post(
        "/api/auth/reset-password", json={"token": token, "new_password": "another-password-1"}
    )
    assert again.status_code == 400
