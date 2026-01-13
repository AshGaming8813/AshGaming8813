#!/usr/bin/env python3
"""
Money Flow Backend API Testing Suite
Tests all backend APIs with realistic data scenarios
"""

import requests
import json
import time
from datetime import datetime, timedelta
import random

# Backend URL from frontend/.env
BASE_URL = "https://money-mirror-3.preview.emergentagent.com/api"

class MoneyFlowTester:
    def __init__(self):
        self.session = requests.Session()
        self.test_user_id = None
        self.test_transactions = []
        self.test_borrow_lend = []
        
    def log(self, message, status="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {status}: {message}")
        
    def test_health_check(self):
        """Test basic API health"""
        self.log("Testing API health check...")
        try:
            response = self.session.get(f"{BASE_URL}/health")
            if response.status_code == 200:
                self.log("✅ Health check passed", "SUCCESS")
                return True
            else:
                self.log(f"❌ Health check failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Health check error: {str(e)}", "ERROR")
            return False
    
    def test_user_registration(self):
        """Test user registration API"""
        self.log("Testing user registration...")
        
        # Test data
        user_data = {
            "name": "Rahul Kumar",
            "pin": "1234"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/users/register", json=user_data)
            
            if response.status_code == 200:
                data = response.json()
                self.test_user_id = data["id"]
                self.log(f"✅ User registered successfully: {data['name']} (ID: {self.test_user_id})", "SUCCESS")
                
                # Verify response structure
                required_fields = ["id", "name", "monthly_income", "one_number_mode", "language"]
                for field in required_fields:
                    if field not in data:
                        self.log(f"❌ Missing field in response: {field}", "ERROR")
                        return False
                        
                return True
            else:
                self.log(f"❌ Registration failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Registration error: {str(e)}", "ERROR")
            return False
    
    def test_user_login(self):
        """Test user login API"""
        self.log("Testing user login...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available for login test", "ERROR")
            return False
            
        login_data = {
            "user_id": self.test_user_id,
            "pin": "1234"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/users/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Login successful: {data['name']}", "SUCCESS")
                return True
            else:
                self.log(f"❌ Login failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Login error: {str(e)}", "ERROR")
            return False
    
    def test_invalid_login(self):
        """Test login with invalid credentials"""
        self.log("Testing invalid login...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available for invalid login test", "ERROR")
            return False
            
        # Test wrong PIN
        login_data = {
            "user_id": self.test_user_id,
            "pin": "9999"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/users/login", json=login_data)
            
            if response.status_code == 401:
                self.log("✅ Invalid PIN correctly rejected", "SUCCESS")
                return True
            else:
                self.log(f"❌ Invalid login should return 401, got: {response.status_code}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Invalid login test error: {str(e)}", "ERROR")
            return False
    
    def test_create_transactions(self):
        """Test creating various transactions"""
        self.log("Testing transaction creation...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available for transaction test", "ERROR")
            return False
        
        # Test transactions with realistic data
        transactions = [
            # Income transactions
            {"user_id": self.test_user_id, "amount": 50000, "type": "in", "description": "Salary"},
            {"user_id": self.test_user_id, "amount": 5000, "type": "in", "description": "Freelance work"},
            
            # Expense transactions with different buckets and value types
            {"user_id": self.test_user_id, "amount": 2500, "type": "out", "bucket": "khana", "description": "Groceries", "value_type": "zarurat"},
            {"user_id": self.test_user_id, "amount": 800, "type": "out", "bucket": "khana", "description": "Restaurant dinner", "value_type": "value"},
            {"user_id": self.test_user_id, "amount": 300, "type": "out", "bucket": "khana", "description": "Expensive coffee", "value_type": "waste"},
            
            {"user_id": self.test_user_id, "amount": 15000, "type": "out", "bucket": "ghar", "description": "Rent", "value_type": "zarurat"},
            {"user_id": self.test_user_id, "amount": 2000, "type": "out", "bucket": "ghar", "description": "Electricity bill", "value_type": "zarurat"},
            
            {"user_id": self.test_user_id, "amount": 500, "type": "out", "bucket": "safar", "description": "Auto rickshaw", "value_type": "zarurat"},
            {"user_id": self.test_user_id, "amount": 1200, "type": "out", "bucket": "safar", "description": "Uber ride", "value_type": "value"},
            
            {"user_id": self.test_user_id, "amount": 3000, "type": "out", "bucket": "zarurat", "description": "Mobile recharge", "value_type": "zarurat"},
            {"user_id": self.test_user_id, "amount": 1500, "type": "out", "bucket": "zarurat", "description": "Medicines", "value_type": "zarurat"},
            
            {"user_id": self.test_user_id, "amount": 5000, "type": "out", "bucket": "bachaav", "description": "Fixed deposit", "value_type": "value"},
            
            # Some waste spending for intelligence testing
            {"user_id": self.test_user_id, "amount": 150, "type": "out", "bucket": "khana", "description": "Impulse snacks", "value_type": "waste"},
            {"user_id": self.test_user_id, "amount": 200, "type": "out", "bucket": "zarurat", "description": "Unnecessary gadget", "value_type": "waste"},
        ]
        
        success_count = 0
        
        for tx in transactions:
            try:
                response = self.session.post(f"{BASE_URL}/transactions", json=tx)
                
                if response.status_code == 200:
                    data = response.json()
                    self.test_transactions.append(data["id"])
                    success_count += 1
                    self.log(f"✅ Transaction created: {tx['type']} ₹{tx['amount']} - {tx.get('description', 'No desc')}")
                else:
                    self.log(f"❌ Transaction failed: {response.status_code} - {response.text}", "ERROR")
                    
            except Exception as e:
                self.log(f"❌ Transaction error: {str(e)}", "ERROR")
        
        if success_count == len(transactions):
            self.log(f"✅ All {success_count} transactions created successfully", "SUCCESS")
            return True
        else:
            self.log(f"❌ Only {success_count}/{len(transactions)} transactions created", "ERROR")
            return False
    
    def test_get_transactions(self):
        """Test getting user transactions"""
        self.log("Testing get transactions...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        try:
            response = self.session.get(f"{BASE_URL}/transactions/{self.test_user_id}")
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Retrieved {len(data)} transactions", "SUCCESS")
                
                # Verify transaction structure
                if data:
                    tx = data[0]
                    required_fields = ["id", "amount", "type", "description", "value_type", "created_at"]
                    for field in required_fields:
                        if field not in tx:
                            self.log(f"❌ Missing field in transaction: {field}", "ERROR")
                            return False
                
                return True
            else:
                self.log(f"❌ Get transactions failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Get transactions error: {str(e)}", "ERROR")
            return False
    
    def test_money_flow(self):
        """Test money flow API for different periods"""
        self.log("Testing money flow API...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        periods = ["day", "week", "month"]
        success_count = 0
        
        for period in periods:
            try:
                response = self.session.get(f"{BASE_URL}/flow/{self.test_user_id}?period={period}")
                
                if response.status_code == 200:
                    data = response.json()
                    required_fields = ["money_in", "money_out", "money_left", "period"]
                    
                    if all(field in data for field in required_fields):
                        self.log(f"✅ {period.capitalize()} flow: In=₹{data['money_in']}, Out=₹{data['money_out']}, Left=₹{data['money_left']}")
                        success_count += 1
                    else:
                        self.log(f"❌ Missing fields in {period} flow response", "ERROR")
                else:
                    self.log(f"❌ {period} flow failed: {response.status_code} - {response.text}", "ERROR")
                    
            except Exception as e:
                self.log(f"❌ {period} flow error: {str(e)}", "ERROR")
        
        if success_count == len(periods):
            self.log("✅ All money flow periods tested successfully", "SUCCESS")
            return True
        else:
            self.log(f"❌ Only {success_count}/{len(periods)} flow periods working", "ERROR")
            return False
    
    def test_buckets(self):
        """Test money buckets API"""
        self.log("Testing money buckets API...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        try:
            response = self.session.get(f"{BASE_URL}/buckets/{self.test_user_id}")
            
            if response.status_code == 200:
                data = response.json()
                
                if isinstance(data, list) and len(data) > 0:
                    self.log(f"✅ Retrieved {len(data)} bucket statuses", "SUCCESS")
                    
                    # Verify bucket structure
                    bucket = data[0]
                    required_fields = ["bucket", "name", "spent", "percentage"]
                    for field in required_fields:
                        if field not in bucket:
                            self.log(f"❌ Missing field in bucket: {field}", "ERROR")
                            return False
                    
                    # Log bucket spending
                    for bucket in data:
                        if bucket["spent"] > 0:
                            self.log(f"  {bucket['name']}: ₹{bucket['spent']:.0f} ({bucket['percentage']:.1f}%)")
                    
                    return True
                else:
                    self.log("❌ Empty or invalid bucket response", "ERROR")
                    return False
            else:
                self.log(f"❌ Buckets failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Buckets error: {str(e)}", "ERROR")
            return False
    
    def test_intelligence(self):
        """Test money intelligence API - all 20 features"""
        self.log("Testing money intelligence API...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        try:
            response = self.session.get(f"{BASE_URL}/intelligence/{self.test_user_id}")
            
            if response.status_code == 200:
                data = response.json()
                
                # Check all 20 intelligence features
                required_features = [
                    "leak_amount", "leak_message", "leak_items",
                    "speed_message", "days_to_empty",
                    "pressure_level", "pressure_message",
                    "time_money_message",
                    "best_day", "worst_day",
                    "money_age_days", "money_age_message",
                    "waste_split",
                    "first_loss_today",
                    "future_snapshot",
                    "daily_truth",
                    "control_score", "control_message",
                    "weather", "weather_message",
                    "temperature", "temperature_message",
                    "direction", "direction_message"
                ]
                
                missing_features = []
                for feature in required_features:
                    if feature not in data:
                        missing_features.append(feature)
                
                if not missing_features:
                    self.log("✅ All 20 intelligence features present", "SUCCESS")
                    
                    # Log key intelligence insights
                    self.log(f"  Leak Amount: ₹{data['leak_amount']:.0f}")
                    self.log(f"  Control Score: {data['control_score']}/100")
                    self.log(f"  Pressure Level: {data['pressure_level']}")
                    self.log(f"  Weather: {data['weather']}")
                    self.log(f"  Temperature: {data['temperature']}")
                    self.log(f"  Direction: {data['direction']}")
                    self.log(f"  First Loss Today: {data['first_loss_today']['exists']}")
                    
                    # Test waste split calculation
                    waste_split = data['waste_split']
                    if 'amounts' in waste_split and 'percentages' in waste_split:
                        self.log(f"  Waste Split - Zarurat: ₹{waste_split['amounts']['zarurat']:.0f}, Value: ₹{waste_split['amounts']['value']:.0f}, Waste: ₹{waste_split['amounts']['waste']:.0f}")
                    
                    return True
                else:
                    self.log(f"❌ Missing intelligence features: {missing_features}", "ERROR")
                    return False
            else:
                self.log(f"❌ Intelligence failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Intelligence error: {str(e)}", "ERROR")
            return False
    
    def test_borrow_lend(self):
        """Test borrow/lend API"""
        self.log("Testing borrow/lend API...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        # Create borrow/lend records
        records = [
            {"user_id": self.test_user_id, "person_name": "Amit", "amount": 2000, "type": "lend", "description": "Emergency help"},
            {"user_id": self.test_user_id, "person_name": "Priya", "amount": 1500, "type": "borrow", "description": "Lunch money"},
            {"user_id": self.test_user_id, "person_name": "Rohit", "amount": 5000, "type": "lend", "description": "Bike repair"}
        ]
        
        success_count = 0
        
        # Create records
        for record in records:
            try:
                response = self.session.post(f"{BASE_URL}/borrow-lend", json=record)
                
                if response.status_code == 200:
                    data = response.json()
                    if isinstance(data, dict) and "id" in data:
                        self.test_borrow_lend.append(data["id"])
                        self.log(f"✅ {record['type'].capitalize()} record created: {record['person_name']} - ₹{record['amount']}")
                        success_count += 1
                    else:
                        self.log(f"❌ Invalid borrow/lend response format: {data}", "ERROR")
                else:
                    self.log(f"❌ Borrow/lend creation failed: {response.status_code} - {response.text}", "ERROR")
                    
            except Exception as e:
                self.log(f"❌ Borrow/lend creation error: {str(e)}", "ERROR")
        
        # Get borrow/lend status
        try:
            response = self.session.get(f"{BASE_URL}/borrow-lend/{self.test_user_id}")
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["to_receive", "to_pay", "records"]
                
                if all(field in data for field in required_fields):
                    self.log(f"✅ Borrow/lend status: To receive ₹{data['to_receive']}, To pay ₹{data['to_pay']}")
                    success_count += 1
                else:
                    self.log("❌ Missing fields in borrow/lend status", "ERROR")
            else:
                self.log(f"❌ Get borrow/lend failed: {response.status_code} - {response.text}", "ERROR")
                
        except Exception as e:
            self.log(f"❌ Get borrow/lend error: {str(e)}", "ERROR")
        
        # Test settling a record
        if self.test_borrow_lend:
            try:
                record_id = self.test_borrow_lend[0]
                response = self.session.put(f"{BASE_URL}/borrow-lend/{record_id}/settle")
                
                if response.status_code == 200:
                    self.log("✅ Borrow/lend record settled successfully")
                    success_count += 1
                else:
                    self.log(f"❌ Settle failed: {response.status_code} - {response.text}", "ERROR")
                    
            except Exception as e:
                self.log(f"❌ Settle error: {str(e)}", "ERROR")
        
        if success_count >= 4:  # Create 3 + get status + settle
            self.log("✅ Borrow/lend API working correctly", "SUCCESS")
            return True
        else:
            self.log(f"❌ Borrow/lend API issues: {success_count} operations successful", "ERROR")
            return False
    
    def test_story_generation(self):
        """Test AI story generation API"""
        self.log("Testing AI story generation...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        try:
            response = self.session.get(f"{BASE_URL}/story/{self.test_user_id}")
            
            if response.status_code == 200:
                data = response.json()
                
                if "story" in data and "generated_by" in data:
                    story_length = len(data["story"])
                    self.log(f"✅ Story generated ({story_length} chars) by {data['generated_by']}")
                    
                    # Check if it's AI or fallback
                    if data["generated_by"] == "ai":
                        self.log("✅ AI story generation working with Emergent LLM", "SUCCESS")
                    elif data["generated_by"] == "template":
                        self.log("⚠️  Using template fallback (no LLM key)", "WARNING")
                    else:
                        self.log("⚠️  Using fallback story", "WARNING")
                    
                    return True
                else:
                    self.log("❌ Invalid story response format", "ERROR")
                    return False
            else:
                self.log(f"❌ Story generation failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Story generation error: {str(e)}", "ERROR")
            return False
    
    def test_money_reset(self):
        """Test money reset API"""
        self.log("Testing money reset API...")
        
        if not self.test_user_id:
            self.log("❌ No test user ID available", "ERROR")
            return False
        
        reset_types = ["day", "week", "month"]
        success_count = 0
        
        for reset_type in reset_types:
            try:
                response = self.session.post(f"{BASE_URL}/reset/{self.test_user_id}?reset_type={reset_type}")
                
                if response.status_code == 200:
                    data = response.json()
                    if "message" in data:
                        self.log(f"✅ {reset_type.capitalize()} reset successful")
                        success_count += 1
                    else:
                        self.log(f"❌ Invalid reset response for {reset_type}", "ERROR")
                else:
                    self.log(f"❌ {reset_type} reset failed: {response.status_code} - {response.text}", "ERROR")
                    
            except Exception as e:
                self.log(f"❌ {reset_type} reset error: {str(e)}", "ERROR")
        
        if success_count == len(reset_types):
            self.log("✅ All reset types working", "SUCCESS")
            return True
        else:
            self.log(f"❌ Only {success_count}/{len(reset_types)} reset types working", "ERROR")
            return False
    
    def test_delete_transaction(self):
        """Test transaction deletion"""
        self.log("Testing transaction deletion...")
        
        if not self.test_transactions:
            self.log("❌ No test transactions available for deletion", "ERROR")
            return False
        
        # Delete the first transaction
        transaction_id = self.test_transactions[0]
        
        try:
            response = self.session.delete(f"{BASE_URL}/transactions/{transaction_id}")
            
            if response.status_code == 200:
                self.log("✅ Transaction deleted successfully", "SUCCESS")
                return True
            else:
                self.log(f"❌ Delete failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Delete error: {str(e)}", "ERROR")
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        self.log("=" * 60)
        self.log("STARTING MONEY FLOW BACKEND API TESTS")
        self.log("=" * 60)
        
        test_results = {}
        
        # Test sequence
        tests = [
            ("Health Check", self.test_health_check),
            ("User Registration", self.test_user_registration),
            ("User Login", self.test_user_login),
            ("Invalid Login", self.test_invalid_login),
            ("Create Transactions", self.test_create_transactions),
            ("Get Transactions", self.test_get_transactions),
            ("Money Flow", self.test_money_flow),
            ("Money Buckets", self.test_buckets),
            ("Money Intelligence", self.test_intelligence),
            ("Borrow/Lend", self.test_borrow_lend),
            ("AI Story Generation", self.test_story_generation),
            ("Money Reset", self.test_money_reset),
            ("Delete Transaction", self.test_delete_transaction),
        ]
        
        for test_name, test_func in tests:
            self.log(f"\n--- Testing {test_name} ---")
            try:
                result = test_func()
                test_results[test_name] = result
                if result:
                    self.log(f"✅ {test_name} PASSED\n")
                else:
                    self.log(f"❌ {test_name} FAILED\n")
            except Exception as e:
                self.log(f"❌ {test_name} ERROR: {str(e)}\n", "ERROR")
                test_results[test_name] = False
            
            # Small delay between tests
            time.sleep(0.5)
        
        # Summary
        self.log("=" * 60)
        self.log("TEST SUMMARY")
        self.log("=" * 60)
        
        passed = sum(1 for result in test_results.values() if result)
        total = len(test_results)
        
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{test_name}: {status}")
        
        self.log(f"\nOVERALL: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 ALL TESTS PASSED! Backend is working correctly.", "SUCCESS")
        else:
            self.log(f"⚠️  {total - passed} tests failed. Check the issues above.", "WARNING")
        
        return test_results

if __name__ == "__main__":
    tester = MoneyFlowTester()
    results = tester.run_all_tests()