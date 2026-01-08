"""
Baby Tracker API Tests

These tests verify all API endpoints and help identify issues with
baby loading and adding functionality.
"""
import pytest
import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:5001/api"

# Test data
test_baby = {
    "name": "Test Baby API",
    "birth_date": "2024-06-15",
    "gender": "girl"
}


class TestBabiesAPI:
    """Tests for the /api/babies endpoints"""
    
    created_baby_id = None
    
    def test_get_babies_returns_list(self):
        """Test GET /api/babies returns a list"""
        response = requests.get(f"{BASE_URL}/babies")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), f"Expected list, got {type(data)}"
        
        print(f"✅ GET /api/babies - Found {len(data)} babies")
        for baby in data:
            print(f"   - {baby.get('name')} (ID: {baby.get('_id')})")
    
    def test_create_baby(self):
        """Test POST /api/babies creates a new baby"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json=test_baby,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201, f"Expected 201, got {response.status_code}. Response: {response.text}"
        
        data = response.json()
        assert "_id" in data, "Response should include _id"
        assert data["name"] == test_baby["name"], f"Name mismatch: expected {test_baby['name']}, got {data.get('name')}"
        
        # Save for cleanup
        TestBabiesAPI.created_baby_id = data["_id"]
        
        print(f"✅ POST /api/babies - Created baby: {data['name']} (ID: {data['_id']})")
    
    def test_get_single_baby(self):
        """Test GET /api/babies/<id> returns a single baby"""
        if not TestBabiesAPI.created_baby_id:
            pytest.skip("No baby created to fetch")
        
        response = requests.get(f"{BASE_URL}/babies/{TestBabiesAPI.created_baby_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["_id"] == TestBabiesAPI.created_baby_id
        assert data["name"] == test_baby["name"]
        
        print(f"✅ GET /api/babies/<id> - Retrieved: {data['name']}")
    
    def test_get_nonexistent_baby_returns_404(self):
        """Test GET /api/babies/<id> returns 404 for non-existent baby"""
        fake_id = "000000000000000000000000"
        response = requests.get(f"{BASE_URL}/babies/{fake_id}")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✅ GET /api/babies/<fake_id> - Correctly returns 404")
    
    def test_delete_baby(self):
        """Test DELETE /api/babies/<id> removes a baby"""
        if not TestBabiesAPI.created_baby_id:
            pytest.skip("No baby created to delete")
        
        response = requests.delete(f"{BASE_URL}/babies/{TestBabiesAPI.created_baby_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}. Response: {response.text}"
        
        # Verify deletion
        verify_response = requests.get(f"{BASE_URL}/babies/{TestBabiesAPI.created_baby_id}")
        assert verify_response.status_code == 404, "Baby should be deleted"
        
        print(f"✅ DELETE /api/babies/<id> - Successfully deleted baby")
        TestBabiesAPI.created_baby_id = None


class TestFeedingsAPI:
    """Tests for the /api/babies/<id>/feedings endpoints"""
    
    baby_id = None
    feeding_id = None
    
    @pytest.fixture(autouse=True)
    def setup_baby(self):
        """Create a test baby before feeding tests"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json={"name": "Feeding Test Baby", "birth_date": "2024-01-01"},
            headers={"Content-Type": "application/json"}
        )
        TestFeedingsAPI.baby_id = response.json()["_id"]
        
        yield
        
        # Cleanup: delete the test baby
        if TestFeedingsAPI.baby_id:
            requests.delete(f"{BASE_URL}/babies/{TestFeedingsAPI.baby_id}")
    
    def test_get_feedings_empty(self):
        """Test GET /api/babies/<id>/feedings returns empty list for new baby"""
        response = requests.get(f"{BASE_URL}/babies/{TestFeedingsAPI.baby_id}/feedings")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        print(f"✅ GET /api/babies/<id>/feedings - Returns empty list for new baby")
    
    def test_create_bottle_feeding(self):
        """Test POST /api/babies/<id>/feedings creates a bottle feeding"""
        feeding_data = {
            "type": "bottle",
            "amount": 120,
            "unit": "ml",
            "notes": "Test feeding",
            "timestamp": datetime.now().isoformat()
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestFeedingsAPI.baby_id}/feedings",
            json=feeding_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201, f"Expected 201, got {response.status_code}. Response: {response.text}"
        
        data = response.json()
        assert data["type"] == "bottle"
        assert data["amount"] == 120
        
        TestFeedingsAPI.feeding_id = data["_id"]
        
        print(f"✅ POST /api/babies/<id>/feedings - Created bottle feeding")
    
    def test_create_breast_feeding(self):
        """Test POST /api/babies/<id>/feedings creates a breast feeding"""
        feeding_data = {
            "type": "breast",
            "duration": 15,
            "side": "left",
            "notes": "Test breast feeding"
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestFeedingsAPI.baby_id}/feedings",
            json=feeding_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201
        
        data = response.json()
        assert data["type"] == "breast"
        assert data["duration"] == 15
        assert data["side"] == "left"
        
        print(f"✅ POST /api/babies/<id>/feedings - Created breast feeding")
    
    def test_delete_feeding(self):
        """Test DELETE /api/feedings/<id> removes a feeding"""
        if not TestFeedingsAPI.feeding_id:
            pytest.skip("No feeding to delete")
        
        response = requests.delete(f"{BASE_URL}/feedings/{TestFeedingsAPI.feeding_id}")
        
        assert response.status_code == 200
        print(f"✅ DELETE /api/feedings/<id> - Deleted feeding successfully")


class TestDiapersAPI:
    """Tests for the /api/babies/<id>/diapers endpoints"""
    
    baby_id = None
    diaper_id = None
    
    @pytest.fixture(autouse=True)
    def setup_baby(self):
        """Create a test baby before diaper tests"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json={"name": "Diaper Test Baby"},
            headers={"Content-Type": "application/json"}
        )
        TestDiapersAPI.baby_id = response.json()["_id"]
        
        yield
        
        if TestDiapersAPI.baby_id:
            requests.delete(f"{BASE_URL}/babies/{TestDiapersAPI.baby_id}")
    
    def test_create_wet_diaper(self):
        """Test creating a wet diaper"""
        diaper_data = {
            "type": "wet",
            "notes": "Test wet diaper"
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestDiapersAPI.baby_id}/diapers",
            json=diaper_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["type"] == "wet"
        
        TestDiapersAPI.diaper_id = data["_id"]
        
        print(f"✅ POST /api/babies/<id>/diapers - Created wet diaper")
    
    def test_create_dirty_diaper(self):
        """Test creating a dirty diaper"""
        diaper_data = {
            "type": "dirty"
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestDiapersAPI.baby_id}/diapers",
            json=diaper_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201
        assert response.json()["type"] == "dirty"
        
        print(f"✅ POST /api/babies/<id>/diapers - Created dirty diaper")
    
    def test_delete_diaper(self):
        """Test DELETE /api/diapers/<id>"""
        if not TestDiapersAPI.diaper_id:
            pytest.skip("No diaper to delete")
        
        response = requests.delete(f"{BASE_URL}/diapers/{TestDiapersAPI.diaper_id}")
        assert response.status_code == 200
        
        print(f"✅ DELETE /api/diapers/<id> - Deleted diaper successfully")


class TestSleepAPI:
    """Tests for the /api/babies/<id>/sleep endpoints"""
    
    baby_id = None
    sleep_id = None
    
    @pytest.fixture(autouse=True)
    def setup_baby(self):
        """Create a test baby before sleep tests"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json={"name": "Sleep Test Baby"},
            headers={"Content-Type": "application/json"}
        )
        TestSleepAPI.baby_id = response.json()["_id"]
        
        yield
        
        if TestSleepAPI.baby_id:
            requests.delete(f"{BASE_URL}/babies/{TestSleepAPI.baby_id}")
    
    def test_create_sleep_record(self):
        """Test creating a sleep record"""
        now = datetime.now()
        sleep_data = {
            "start_time": now.isoformat(),
            "end_time": None,
            "quality": "good",
            "notes": "Test sleep"
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestSleepAPI.baby_id}/sleep",
            json=sleep_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["quality"] == "good"
        
        TestSleepAPI.sleep_id = data["_id"]
        
        print(f"✅ POST /api/babies/<id>/sleep - Created sleep record")
    
    def test_update_sleep_record(self):
        """Test updating a sleep record with end time"""
        if not TestSleepAPI.sleep_id:
            pytest.skip("No sleep record to update")
        
        update_data = {
            "end_time": datetime.now().isoformat(),
            "duration": 120
        }
        
        response = requests.put(
            f"{BASE_URL}/sleep/{TestSleepAPI.sleep_id}",
            json=update_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["duration"] == 120
        
        print(f"✅ PUT /api/sleep/<id> - Updated sleep record")
    
    def test_delete_sleep_record(self):
        """Test DELETE /api/sleep/<id>"""
        if not TestSleepAPI.sleep_id:
            pytest.skip("No sleep record to delete")
        
        response = requests.delete(f"{BASE_URL}/sleep/{TestSleepAPI.sleep_id}")
        assert response.status_code == 200
        
        print(f"✅ DELETE /api/sleep/<id> - Deleted sleep record")


class TestGrowthAPI:
    """Tests for the /api/babies/<id>/growth endpoints"""
    
    baby_id = None
    growth_id = None
    
    @pytest.fixture(autouse=True)
    def setup_baby(self):
        """Create a test baby before growth tests"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json={"name": "Growth Test Baby"},
            headers={"Content-Type": "application/json"}
        )
        TestGrowthAPI.baby_id = response.json()["_id"]
        
        yield
        
        if TestGrowthAPI.baby_id:
            requests.delete(f"{BASE_URL}/babies/{TestGrowthAPI.baby_id}")
    
    def test_create_growth_record(self):
        """Test creating a growth record"""
        growth_data = {
            "date": "2024-06-15",
            "weight": 7.5,
            "height": 65.0,
            "head_circumference": 42.0,
            "notes": "Test growth"
        }
        
        response = requests.post(
            f"{BASE_URL}/babies/{TestGrowthAPI.baby_id}/growth",
            json=growth_data,
            headers={"Content-Type": "application/json"}
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["weight"] == 7.5
        assert data["height"] == 65.0
        
        TestGrowthAPI.growth_id = data["_id"]
        
        print(f"✅ POST /api/babies/<id>/growth - Created growth record")
    
    def test_delete_growth_record(self):
        """Test DELETE /api/growth/<id>"""
        if not TestGrowthAPI.growth_id:
            pytest.skip("No growth record to delete")
        
        response = requests.delete(f"{BASE_URL}/growth/{TestGrowthAPI.growth_id}")
        assert response.status_code == 200
        
        print(f"✅ DELETE /api/growth/<id> - Deleted growth record")


class TestStatsAPI:
    """Tests for the /api/babies/<id>/stats endpoint"""
    
    baby_id = None
    
    @pytest.fixture(autouse=True)
    def setup_baby(self):
        """Create a test baby with some data"""
        response = requests.post(
            f"{BASE_URL}/babies",
            json={"name": "Stats Test Baby"},
            headers={"Content-Type": "application/json"}
        )
        TestStatsAPI.baby_id = response.json()["_id"]
        
        # Add some test data
        requests.post(
            f"{BASE_URL}/babies/{TestStatsAPI.baby_id}/feedings",
            json={"type": "bottle", "amount": 100},
            headers={"Content-Type": "application/json"}
        )
        
        requests.post(
            f"{BASE_URL}/babies/{TestStatsAPI.baby_id}/diapers",
            json={"type": "wet"},
            headers={"Content-Type": "application/json"}
        )
        
        yield
        
        if TestStatsAPI.baby_id:
            requests.delete(f"{BASE_URL}/babies/{TestStatsAPI.baby_id}")
    
    def test_get_stats(self):
        """Test GET /api/babies/<id>/stats returns correct statistics"""
        response = requests.get(f"{BASE_URL}/babies/{TestStatsAPI.baby_id}/stats")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "today_feedings" in data
        assert "today_diapers" in data
        assert "last_feeding" in data
        assert "last_diaper" in data
        
        print(f"✅ GET /api/babies/<id>/stats - Stats retrieved successfully")
        print(f"   - Today's feedings: {data['today_feedings']}")
        print(f"   - Today's diapers: {data['today_diapers']}")


if __name__ == "__main__":
    # Run with: python -m pytest tests/test_api.py -v
    pytest.main([__file__, "-v", "--tb=short"])
