"""Backend API tests for Swastik Emporium Bill Generator."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://pooja-invoice-maker.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# -------- Health --------
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


# -------- Menu --------
def test_menu_list_seeded(session):
    r = session.get(f"{API}/menu")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 30, f"expected >=30 seeded items, got {len(data)}"
    # validate shape
    item = data[0]
    for k in ["id", "name", "category", "price", "unit", "active"]:
        assert k in item
    assert "_id" not in item


def test_menu_filter_by_category(session):
    r = session.get(f"{API}/menu", params={"category": "Agarbatti & Dhoop"})
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 1
    assert all(i["category"] == "Agarbatti & Dhoop" for i in data)


def test_menu_search_q(session):
    r = session.get(f"{API}/menu", params={"q": "Diya"})
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 1
    assert all("diya" in i["name"].lower() for i in data)


def test_categories_distinct(session):
    r = session.get(f"{API}/categories")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert "Agarbatti & Dhoop" in data
    # sorted ascending
    assert data == sorted(data)


# -------- Menu CRUD --------
@pytest.fixture(scope="module")
def created_menu_id(session):
    payload = {
        "name": "TEST_Pooja_Item",
        "category": "TEST_Category",
        "price": 99.5,
        "unit": "pkt",
        "hsn": "9999",
    }
    r = session.post(f"{API}/menu", json=payload)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["name"] == "TEST_Pooja_Item"
    assert body["price"] == 99.5
    assert body["active"] is True
    yield body["id"]
    # teardown
    session.delete(f"{API}/menu/{body['id']}")


def test_menu_get_after_create(session, created_menu_id):
    r = session.get(f"{API}/menu", params={"q": "TEST_Pooja_Item", "active_only": False})
    assert r.status_code == 200
    ids = [i["id"] for i in r.json()]
    assert created_menu_id in ids


def test_menu_update(session, created_menu_id):
    r = session.put(f"{API}/menu/{created_menu_id}", json={"price": 150.0, "name": "TEST_Pooja_Item_Upd"})
    assert r.status_code == 200
    body = r.json()
    assert body["price"] == 150.0
    assert body["name"] == "TEST_Pooja_Item_Upd"
    # Verify persistence via list
    r2 = session.get(f"{API}/menu", params={"q": "TEST_Pooja_Item_Upd", "active_only": False})
    items = r2.json()
    found = [i for i in items if i["id"] == created_menu_id]
    assert found and found[0]["price"] == 150.0


def test_menu_update_no_fields(session, created_menu_id):
    r = session.put(f"{API}/menu/{created_menu_id}", json={})
    assert r.status_code == 400


def test_menu_update_not_found(session):
    r = session.put(f"{API}/menu/non-existent-id-xyz", json={"price": 1.0})
    assert r.status_code == 404


def test_menu_delete_not_found(session):
    r = session.delete(f"{API}/menu/non-existent-xyz")
    assert r.status_code == 404


# -------- Bills --------
@pytest.fixture(scope="module")
def menu_item_for_bill(session):
    r = session.get(f"{API}/menu")
    items = r.json()
    return items[0]


def test_create_bill_math_and_invoice_no(session, menu_item_for_bill):
    it = menu_item_for_bill
    payload = {
        "customer_name": "TEST_Customer",
        "customer_phone": "9999988888",
        "items": [
            {
                "item_id": it["id"],
                "name": it["name"],
                "price": 100.0,
                "quantity": 2,
                "unit": it["unit"],
                "hsn": it.get("hsn"),
                "line_total": 200.0,
            },
            {
                "item_id": it["id"],
                "name": it["name"],
                "price": 50.0,
                "quantity": 3,
                "unit": it["unit"],
                "hsn": it.get("hsn"),
                "line_total": 150.0,
            },
        ],
        "discount": 50.0,
        "cgst_rate": 9,
        "sgst_rate": 9,
        "payment_mode": "UPI",
    }
    r = session.post(f"{API}/bills", json=payload)
    assert r.status_code == 200, r.text
    b = r.json()
    # Math check: subtotal 350, taxable 300, cgst 27, sgst 27, grand 354
    assert b["subtotal"] == 350.0
    assert b["discount"] == 50.0
    assert b["taxable_amount"] == 300.0
    assert b["cgst_amount"] == 27.0
    assert b["sgst_amount"] == 27.0
    assert b["grand_total"] == 354.0
    # Invoice format
    import re
    assert re.match(r"^SE/\d{4}/\d{5}$", b["invoice_no"]), b["invoice_no"]
    # GET round-trip
    r2 = session.get(f"{API}/bills/{b['id']}")
    assert r2.status_code == 200
    assert r2.json()["invoice_no"] == b["invoice_no"]
    assert r2.json()["grand_total"] == 354.0
    # cleanup
    session.delete(f"{API}/bills/{b['id']}")


def test_create_bill_invoice_increments(session, menu_item_for_bill):
    it = menu_item_for_bill
    payload_base = {
        "customer_name": "TEST_Inc",
        "items": [{
            "item_id": it["id"], "name": it["name"], "price": 10.0,
            "quantity": 1, "unit": it["unit"], "hsn": it.get("hsn"), "line_total": 10.0,
        }],
    }
    r1 = session.post(f"{API}/bills", json=payload_base)
    r2 = session.post(f"{API}/bills", json=payload_base)
    assert r1.status_code == 200 and r2.status_code == 200
    inv1 = r1.json()["invoice_no"]
    inv2 = r2.json()["invoice_no"]
    n1 = int(inv1.split("/")[-1])
    n2 = int(inv2.split("/")[-1])
    assert n2 == n1 + 1
    # cleanup
    session.delete(f"{API}/bills/{r1.json()['id']}")
    session.delete(f"{API}/bills/{r2.json()['id']}")


def test_create_bill_empty_items(session):
    r = session.post(f"{API}/bills", json={"customer_name": "X", "items": []})
    assert r.status_code == 400


def test_bills_search(session, menu_item_for_bill):
    it = menu_item_for_bill
    payload = {
        "customer_name": "TEST_SEARCH_Ravi",
        "customer_phone": "8888777766",
        "items": [{
            "item_id": it["id"], "name": it["name"], "price": 10.0,
            "quantity": 1, "unit": it["unit"], "hsn": it.get("hsn"), "line_total": 10.0,
        }],
    }
    r = session.post(f"{API}/bills", json=payload)
    bid = r.json()["id"]
    # search by name
    r2 = session.get(f"{API}/bills", params={"q": "TEST_SEARCH_Ravi"})
    assert r2.status_code == 200
    assert any(b["id"] == bid for b in r2.json())
    # search by phone
    r3 = session.get(f"{API}/bills", params={"q": "8888777766"})
    assert any(b["id"] == bid for b in r3.json())
    # search by invoice_no fragment
    inv = r.json()["invoice_no"]
    r4 = session.get(f"{API}/bills", params={"q": inv})
    assert any(b["id"] == bid for b in r4.json())
    session.delete(f"{API}/bills/{bid}")


def test_get_bill_not_found(session):
    r = session.get(f"{API}/bills/non-existent-bill")
    assert r.status_code == 404


def test_delete_bill_not_found(session):
    r = session.delete(f"{API}/bills/non-existent-bill")
    assert r.status_code == 404


# -------- Stats --------
def test_stats(session):
    r = session.get(f"{API}/stats")
    assert r.status_code == 200
    data = r.json()
    for k in ["total_bills", "active_items", "total_revenue"]:
        assert k in data
    assert isinstance(data["total_bills"], int)
    assert isinstance(data["active_items"], int)
    assert data["active_items"] >= 30
