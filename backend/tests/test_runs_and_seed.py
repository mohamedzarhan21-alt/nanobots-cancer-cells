"""Run validation, share rules, model socket and seed script."""

from __future__ import annotations

from pydantic import SecretStr
from sqlalchemy import select

from app.core.config import Settings
from app.models import ContentItem, Role
from app.seed import run_seed
from app.services.detection import get_provider, model_status
from tests.conftest import Actor, World, run_payload


def test_prepare_returns_validated_parameters_with_seed(user: Actor) -> None:
    response = user.post("/api/simulations/prepare", json={"scenario": "large_tumor"})
    assert response.status_code == 200
    body = response.json()
    assert body["scenario"] == "large_tumor"
    assert 0 <= body["seed"] < 2**32
    fixed = user.post("/api/simulations/prepare", json={"scenario": "large_tumor", "seed": 5})
    assert fixed.json()["seed"] == 5


def test_prepare_rejects_out_of_range_options(user: Actor) -> None:
    response = user.post(
        "/api/simulations/prepare", json={"scenario": "small_tumor", "nanobot_count": 5000}
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_save_rename_delete_run(user: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload("First")).json()["id"]
    assert user.patch(f"/api/runs/{run_id}", json={"name": "Renamed"}).json()["name"] == "Renamed"
    assert [r["name"] for r in user.get("/api/runs").json()] == ["Renamed"]
    assert user.delete(f"/api/runs/{run_id}").status_code == 204
    assert user.get("/api/runs").json() == []


def test_run_payload_with_bad_cell_state_is_rejected(user: Actor) -> None:
    payload = run_payload()
    payload["result"]["cells"][0]["state"] = "invented"
    assert user.post("/api/runs", json=payload).status_code == 422


def test_only_verified_doctors_can_receive_a_share(user: Actor, other_user: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    assert (
        user.post(f"/api/runs/{run_id}/shares", json={"doctor_id": other_user.user_id}).status_code
        == 404
    )


def test_doctor_list_exposes_only_names(user: Actor, doctor: Actor) -> None:
    doctors = user.get("/api/doctors").json()
    assert doctors == [{"id": doctor.user_id, "name": "Doctor"}]


def test_share_can_be_restored_after_revoke(user: Actor, doctor: Actor) -> None:
    run_id = user.post("/api/runs", json=run_payload()).json()["id"]
    user.post(f"/api/runs/{run_id}/shares", json={"doctor_id": doctor.user_id})
    user.delete(f"/api/runs/{run_id}/shares/{doctor.user_id}")
    assert (
        user.post(f"/api/runs/{run_id}/shares", json={"doctor_id": doctor.user_id}).status_code
        == 201
    )
    assert doctor.get(f"/api/runs/{run_id}").status_code == 200


def test_model_socket_defaults_to_not_connected(visitor: Actor) -> None:
    assert visitor.get("/api/model/status").json() == {"provider": "none", "connected": False}
    assert get_provider("none") is None
    assert model_status("none").connected is False


def test_seed_creates_accounts_without_exposing_passwords(world: World) -> None:
    settings = Settings(
        database_url="sqlite://",
        seed_admin_email="seed-admin@site.example.com",
        seed_admin_password=SecretStr("seed-admin-password"),
    )
    lines = run_seed(settings, world.app.state.engine)
    assert any("seed-admin@site.example.com (created)" in line for line in lines)
    assert not any("seed-admin-password" in line for line in lines)
    with world.db() as db:
        items = list(db.scalars(select(ContentItem)))
        assert {i.is_medical for i in items} == {True, False}
        assert all(i.status == "draft" for i in items if i.is_medical)
    admin = world.anonymous()
    admin.email = "seed-admin@site.example.com"
    assert admin.login("seed-admin-password").status_code == 200
    assert admin.http.get("/api/auth/me").json()["user"]["role"] == Role.ADMIN


def _imaging_payload() -> dict[str, object]:
    return {
        "name": "Lung CT sample",
        "parameters": {"scenario": "lung_ct_sample", "seed": 1},
        "result": {
            "kind": "imaging",
            "model_version": "sample-annotation-1",
            "imaging": {
                "sample_id": "lung_adenocarcinoma_ct",
                "image_url": "/samples/lung-adenocarcinoma-ct.jpg",
                "cancer_type": "adenocarcinoma",
                "grade": None,
                "stage": None,
                "regions": [
                    {"id": "tumor_1", "kind": "tumor", "x": 0.57, "y": 0.43, "w": 0.18, "h": 0.21}
                ],
            },
        },
    }


def test_imaging_result_is_saved_and_listed(user: Actor) -> None:
    created = user.post("/api/runs", json=_imaging_payload())
    assert created.status_code == 201
    listed = user.get("/api/runs").json()
    assert listed[0]["result_json"]["imaging"]["cancer_type"] == "adenocarcinoma"
    assert listed[0]["result_json"]["imaging"]["is_sample"] is True


def test_imaging_result_rejects_bad_input(user: Actor) -> None:
    payload = _imaging_payload()
    payload["result"]["imaging"]["image_url"] = "https://evil.example.com/x.jpg"  # type: ignore[index]
    assert user.post("/api/runs", json=payload).status_code == 422
    missing = _imaging_payload()
    del missing["result"]["imaging"]  # type: ignore[attr-defined]
    assert user.post("/api/runs", json=missing).status_code == 422


def test_same_site_origin_is_accepted_and_foreign_origin_rejected(visitor: Actor) -> None:
    body = {"email": "nobody@site.example.com", "password": "wrong-password"}
    same = visitor.http.post("/api/auth/login", json=body, headers={"origin": "http://testserver"})
    assert same.status_code == 401
    foreign = visitor.http.post(
        "/api/auth/login", json=body, headers={"origin": "https://evil.example.com"}
    )
    assert foreign.status_code == 403
