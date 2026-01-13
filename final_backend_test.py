#!/usr/bin/env python3
"""
Final comprehensive test for Money Flow Backend APIs
"""

import requests
import json
from datetime import datetime

BASE_URL = "https://money-mirror-3.preview.emergentagent.com/api"

def log(message, status="INFO"):
    timestamp = datetime.now().strftime("%H:%M:%S")
    print(f"[{timestamp}] {status}: {message}")

def test_complete_flow():
    """Test complete Money Flow backend functionality"""
    log("=" * 60)
    log("COMPREHENSIVE MONEY FLOW BACKEND TEST")
    log("=" * 60)
    
    session = requests.Session()
    test_results = {}
    
    # 1. Health Check
    log("1. Testing Health Check...")
    try:
        response = session.get(f"{BASE_URL}/health")
        test_results["Health Check"] = response.status_code == 200
        log(f"✅ Health check: {response.status_code}" if response.status_code == 200 else f"❌ Health check failed: {response.status_code}")
    except Exception as e:
        test_results["Health Check"] = False
        log(f"❌ Health check error: {e}", "ERROR")
    
    # 2. User Registration
    log("\n2. Testing User Registration...")
    user_data = {"name": "Test User", "pin": "1234"}
    try:
        response = session.post(f"{BASE_URL}/users/register", json=user_data)
        if response.status_code == 200:
            user_id = response.json()["id"]
            test_results["User Registration"] = True
            log(f"✅ User registered: {user_id}")
        else:
            test_results["User Registration"] = False
            log(f"❌ Registration failed: {response.status_code}")
            return test_results
    except Exception as e:
        test_results["User Registration"] = False
        log(f"❌ Registration error: {e}", "ERROR")
        return test_results
    
    # 3. User Login
    log("\n3. Testing User Login...")
    login_data = {"user_id": user_id, "pin": "1234"}
    try:
        response = session.post(f"{BASE_URL}/users/login", json=login_data)
        test_results["User Login"] = response.status_code == 200
        log(f"✅ Login successful" if response.status_code == 200 else f"❌ Login failed: {response.status_code}")
    except Exception as e:
        test_results["User Login"] = False
        log(f"❌ Login error: {e}", "ERROR")
    
    # 4. Create Transactions
    log("\n4. Testing Transaction Creation...")
    transactions = [
        {"user_id": user_id, "amount": 50000, "type": "in", "description": "Salary"},
        {"user_id": user_id, "amount": 2500, "type": "out", "bucket": "khana", "description": "Groceries", "value_type": "zarurat"},
        {"user_id": user_id, "amount": 300, "type": "out", "bucket": "khana", "description": "Coffee", "value_type": "waste"},
        {"user_id": user_id, "amount": 15000, "type": "out", "bucket": "ghar", "description": "Rent", "value_type": "zarurat"},
        {"user_id": user_id, "amount": 1200, "type": "out", "bucket": "safar", "description": "Travel", "value_type": "value"},
    ]
    
    created_count = 0
    transaction_ids = []
    for tx in transactions:
        try:
            response = session.post(f"{BASE_URL}/transactions", json=tx)
            if response.status_code == 200:
                created_count += 1
                transaction_ids.append(response.json()["id"])
        except Exception as e:
            log(f"❌ Transaction error: {e}", "ERROR")
    
    test_results["Transaction Creation"] = created_count == len(transactions)
    log(f"✅ Created {created_count}/{len(transactions)} transactions")
    
    # 5. Get Transactions
    log("\n5. Testing Get Transactions...")
    try:
        response = session.get(f"{BASE_URL}/transactions/{user_id}")
        test_results["Get Transactions"] = response.status_code == 200 and len(response.json()) > 0
        log(f"✅ Retrieved {len(response.json())} transactions" if response.status_code == 200 else f"❌ Get transactions failed")
    except Exception as e:
        test_results["Get Transactions"] = False
        log(f"❌ Get transactions error: {e}", "ERROR")
    
    # 6. Money Flow
    log("\n6. Testing Money Flow...")
    flow_success = 0
    for period in ["day", "week", "month"]:
        try:
            response = session.get(f"{BASE_URL}/flow/{user_id}?period={period}")
            if response.status_code == 200:
                data = response.json()
                flow_success += 1
                log(f"  {period}: In=₹{data['money_in']}, Out=₹{data['money_out']}, Left=₹{data['money_left']}")
        except Exception as e:
            log(f"❌ {period} flow error: {e}", "ERROR")
    
    test_results["Money Flow"] = flow_success == 3
    log(f"✅ Money flow working for {flow_success}/3 periods")
    
    # 7. Money Buckets
    log("\n7. Testing Money Buckets...")
    try:
        response = session.get(f"{BASE_URL}/buckets/{user_id}")
        if response.status_code == 200:
            buckets = response.json()
            test_results["Money Buckets"] = len(buckets) == 5
            log(f"✅ Retrieved {len(buckets)} bucket statuses")
            for bucket in buckets:
                if bucket["spent"] > 0:
                    log(f"  {bucket['name']}: ₹{bucket['spent']:.0f} ({bucket['percentage']:.1f}%)")
        else:
            test_results["Money Buckets"] = False
            log(f"❌ Buckets failed: {response.status_code}")
    except Exception as e:
        test_results["Money Buckets"] = False
        log(f"❌ Buckets error: {e}", "ERROR")
    
    # 8. Money Intelligence
    log("\n8. Testing Money Intelligence...")
    try:
        response = session.get(f"{BASE_URL}/intelligence/{user_id}")
        if response.status_code == 200:
            intel = response.json()
            required_features = ["leak_amount", "control_score", "pressure_level", "weather", "temperature", "direction", "waste_split", "first_loss_today"]
            has_all_features = all(feature in intel for feature in required_features)
            test_results["Money Intelligence"] = has_all_features
            
            if has_all_features:
                log(f"✅ All intelligence features present")
                log(f"  Control Score: {intel['control_score']}/100")
                log(f"  Pressure: {intel['pressure_level']}")
                log(f"  Weather: {intel['weather']}")
                log(f"  Leak Amount: ₹{intel['leak_amount']}")
            else:
                log(f"❌ Missing intelligence features")
        else:
            test_results["Money Intelligence"] = False
            log(f"❌ Intelligence failed: {response.status_code}")
    except Exception as e:
        test_results["Money Intelligence"] = False
        log(f"❌ Intelligence error: {e}", "ERROR")
    
    # 9. Borrow/Lend
    log("\n9. Testing Borrow/Lend...")
    borrow_lend_success = 0
    
    # Create records
    records = [
        {"user_id": user_id, "person_name": "Amit", "amount": 2000, "type": "lend", "description": "Help"},
        {"user_id": user_id, "person_name": "Priya", "amount": 1500, "type": "borrow", "description": "Lunch"}
    ]
    
    record_ids = []
    for record in records:
        try:
            response = session.post(f"{BASE_URL}/borrow-lend", json=record)
            if response.status_code == 200:
                borrow_lend_success += 1
                record_ids.append(response.json()["id"])
        except Exception as e:
            log(f"❌ Borrow/lend creation error: {e}", "ERROR")
    
    # Get status
    try:
        response = session.get(f"{BASE_URL}/borrow-lend/{user_id}")
        if response.status_code == 200:
            data = response.json()
            borrow_lend_success += 1
            log(f"  Status: To receive ₹{data['to_receive']}, To pay ₹{data['to_pay']}")
    except Exception as e:
        log(f"❌ Get borrow/lend error: {e}", "ERROR")
    
    # Settle record
    if record_ids:
        try:
            response = session.put(f"{BASE_URL}/borrow-lend/{record_ids[0]}/settle")
            if response.status_code == 200:
                borrow_lend_success += 1
        except Exception as e:
            log(f"❌ Settle error: {e}", "ERROR")
    
    test_results["Borrow/Lend"] = borrow_lend_success >= 3
    log(f"✅ Borrow/lend operations: {borrow_lend_success}/4 successful")
    
    # 10. AI Story Generation
    log("\n10. Testing AI Story Generation...")
    try:
        response = session.get(f"{BASE_URL}/story/{user_id}")
        if response.status_code == 200:
            story_data = response.json()
            test_results["AI Story"] = "story" in story_data and len(story_data["story"]) > 0
            log(f"✅ Story generated ({len(story_data['story'])} chars) by {story_data.get('generated_by', 'unknown')}")
        else:
            test_results["AI Story"] = False
            log(f"❌ Story generation failed: {response.status_code}")
    except Exception as e:
        test_results["AI Story"] = False
        log(f"❌ Story error: {e}", "ERROR")
    
    # 11. Money Reset
    log("\n11. Testing Money Reset...")
    reset_success = 0
    for reset_type in ["day", "week", "month"]:
        try:
            response = session.post(f"{BASE_URL}/reset/{user_id}?reset_type={reset_type}")
            if response.status_code == 200:
                reset_success += 1
        except Exception as e:
            log(f"❌ {reset_type} reset error: {e}", "ERROR")
    
    test_results["Money Reset"] = reset_success == 3
    log(f"✅ Reset operations: {reset_success}/3 successful")
    
    # 12. Delete Transaction
    log("\n12. Testing Transaction Deletion...")
    if transaction_ids:
        try:
            response = session.delete(f"{BASE_URL}/transactions/{transaction_ids[0]}")
            test_results["Delete Transaction"] = response.status_code == 200
            log(f"✅ Transaction deleted" if response.status_code == 200 else f"❌ Delete failed: {response.status_code}")
        except Exception as e:
            test_results["Delete Transaction"] = False
            log(f"❌ Delete error: {e}", "ERROR")
    else:
        test_results["Delete Transaction"] = False
        log("❌ No transactions to delete")
    
    # Summary
    log("\n" + "=" * 60)
    log("FINAL TEST SUMMARY")
    log("=" * 60)
    
    passed = sum(1 for result in test_results.values() if result)
    total = len(test_results)
    
    for test_name, result in test_results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        log(f"{test_name}: {status}")
    
    log(f"\nOVERALL RESULT: {passed}/{total} tests passed")
    
    if passed == total:
        log("🎉 ALL BACKEND TESTS PASSED! Money Flow API is fully functional.", "SUCCESS")
    else:
        log(f"⚠️  {total - passed} tests failed. Backend has some issues.", "WARNING")
    
    return test_results

if __name__ == "__main__":
    test_complete_flow()