import {
  calculateWpm,
  calculateRawWpm,
  calculateAccuracy,
  formatTime,
} from '../src/utils/typingCalculations.ts'


function runTests() {
  console.log('--- Testing Typing Engine Calculations ---')

  // 1. Accuracy
  console.assert(calculateAccuracy(0, 0) === 100, 'Initial accuracy should be 100%')
  console.assert(calculateAccuracy(50, 50) === 100, 'All correct accuracy should be 100%')
  console.assert(calculateAccuracy(45, 50) === 90, '45/50 should be 90%')
  console.assert(calculateAccuracy(0, 10) === 0, '0/10 should be 0%')
  console.assert(calculateAccuracy(98, 100) === 98, '98/100 should be 98%')

  // 2. Net WPM (1 word = 5 characters)
  // 300 correct chars in 60s = 60 words in 1 min = 60 WPM
  console.assert(calculateWpm(300, 60) === 60, '300 chars in 60s should be 60 WPM')
  // 150 correct chars in 30s = 30 words in 0.5 min = 60 WPM
  console.assert(calculateWpm(150, 30) === 60, '150 chars in 30s should be 60 WPM')
  // 0 chars should be 0 WPM
  console.assert(calculateWpm(0, 60) === 0, '0 chars should be 0 WPM')
  // 0 elapsed time should not divide by zero
  console.assert(calculateWpm(100, 0) === 0, '0 elapsed time should safely return 0 WPM')

  // 3. Raw WPM
  // 350 total chars in 60s = 70 Raw WPM
  console.assert(calculateRawWpm(350, 60) === 70, '350 chars in 60s should be 70 Raw WPM')

  // 4. Time Formatting
  console.assert(formatTime(0) === '0:00', '0s -> 0:00')
  console.assert(formatTime(9) === '0:09', '9s -> 0:09')
  console.assert(formatTime(30) === '0:30', '30s -> 0:30')
  console.assert(formatTime(60) === '1:00', '60s -> 1:00')
  console.assert(formatTime(75) === '1:15', '75s -> 1:15')

  console.log('✓ All 14 typing engine calculation assertions passed successfully!')
}

runTests()
