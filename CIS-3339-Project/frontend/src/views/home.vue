<!-- This is the home view - which shows a dashboard -->

<template>
  <main>
    <div>
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        Dashboard
      </h1>
      <br />

      <!-- F2: Display a login prompt for unauthenticated users -->
      <div v-if="!user.isLoggedIn" class="text-center py-5">
        <h4>Please log in to view the dashboard</h4>
        <p>You must be logged in to access organization data.</p>

        <router-link to="/login" class="inline-block bg-red-700 hover:bg-red-800 text-white rounded px-4 py-2 mt-4">
          Log In
        </router-link>
      </div>

      <div v-else>

        <!-- Events Attendance section -->
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div class="ml-10"></div>
          <div class="flex flex-col col-span-2">
            <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
              Events Attendance
            </h1>

            <!-- F2: Loading state -->
            <p v-if="loading" class="text-center text-gray-500 py-10">
              Loading event attendance...
            </p>

            <!-- F2: Error state and retry button -->
            <div v-else-if="error" class="text-center py-10">
              <p class="text-red-700 mb-4">
                {{ error }}
              </p>

              <button class="bg-red-700 text-white rounded px-4 py-2" @click="getAttendanceData()">
                Retry
              </button>
            </div>

            <!-- F2: Empty state -->
            <div v-else-if="!recentEvents.length" class="flex justify-center mt-10">
              No events found.
            </div>

            <!-- Successful response -->
            <div v-else>
              <table class="min-w-full shadow-md rounded">
                <thead class="bg-gray-50 text-xl">
                  <tr class="p-4 text-left">
                    <th class="p-4 text-left">Event Name</th>
                    <th class="p-4 text-left">Event Date</th>
                    <th class="p-4 text-left">Number of Attendees</th>
                  </tr>
                </thead>

                <tbody class="divide-y divide-gray-300">
                  <tr v-for="event in recentEvents" :key="event._id" @click="editEvent(event._id)">
                    <td class="p-2 text-left">{{ event.name }}</td>
                    <td class="p-2 text-left">{{ formatDate(event.date) }}</td>
                    <td class="p-2 text-left">{{ event.attendees.length }}</td>
                  </tr>
                </tbody>
              </table>

              <AttendanceChart :label="labels" :chart-data="chartData" />
            </div>
          </div>
        </div>

        <!-- Clients by ZIP Code section -->
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div class="ml-10"></div>
          <div class="flex flex-col col-span-2">
            <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
              Clients by Zip Code
            </h1>

            <!-- F2: Loading state -->
            <p v-if="zipLoading" class="text-center text-gray-500 py-10">
              Loading client ZIP codes...
            </p>

            <!-- F2: Error state and retry button -->
            <div v-else-if="zipError" class="text-center py-10">
              <p class="text-red-700 mb-4">
                {{ zipError }}
              </p>

              <button class="bg-red-700 text-white rounded px-4 py-2" @click="getZipData()">
                Retry
              </button>
            </div>

            <!-- F2: Empty state -->
            <div v-else-if="!zips.length" class="flex justify-center mt-10">
              No clients found.
            </div>

            <!-- Successful response -->
            <div v-else>
              <table class="min-w-full shadow-md rounded">
                <thead class="bg-gray-50 text-xl">
                  <tr class="p-4 text-left">
                    <th class="p-4 text-left">Zip Number</th>
                    <th class="p-4 text-left">Client Count</th>
                  </tr>
                </thead>

                <tbody class="divide-y divide-gray-300">
                  <tr v-for="zip in zips" :key="zip._id">
                    <td class="p-2 text-left">{{ zip._id }}</td>
                    <td class="p-2 text-left">{{ zip.count }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="flex justify-center mt-10">
                <ZipChart :label="zipLabels" :chart-data="zipChartData" />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import AttendanceChart from '../components/barChart.vue'
import ZipChart from '../components/donutZipChart.vue'
import { getAttendance, getClientsByZipCode } from '../api/api'
import { useApi } from '../composables/useApi'
import { useLoggedInUserStore } from '../store/loggedInUser'

const router = useRouter()
const user = useLoggedInUserStore()

// F2: Independent API state for event attendance
const {
  data: attendance,
  loading,
  error,
  execute: getAttendanceData
} = useApi(getAttendance)

// F2: Independent API state for client ZIP codes
const {
  data: zipData,
  loading: zipLoading,
  error: zipError,
  execute: getZipData
} = useApi(getClientsByZipCode)

// Composition API: Computed dashboard records
const recentEvents = computed(() => attendance.value || [])
const zips = computed(() => zipData.value || [])

// Composition API: Automatically calculate chart values
// whenever the API response changes.
const labels = computed(() =>
  recentEvents.value.map(
    (item) => `${item.name} (${formatDate(item.date)})`
  )
)

const chartData = computed(() =>
  recentEvents.value.map(
    (item) => item.attendees.length
  )
)

const zipLabels = computed(() =>
  zips.value.map((item) => item._id)
)

const zipChartData = computed(() =>
  zips.value.map((item) => item.count)
)

// Preserve existing UTC date formatting
function formatDate(date) {
  const isoDate = new Date(date)
  const year = isoDate.getUTCFullYear()
  const month = String(isoDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(isoDate.getUTCDate()).padStart(2, '0')

  return `${month}/${day}/${year}`
}

// Navigate to the selected event's details
function editEvent(id) {
  router.push({
    name: 'eventdetails',
    params: { id }
  })
}

// F2: Only retrieve protected dashboard data when authenticated.
// React to login and logout state changes.
watch(
  () => user.isLoggedIn,
  (isLoggedIn) => {
    if (isLoggedIn) {
      getAttendanceData()
      getZipData()
    } else {
      attendance.value = null
      zipData.value = null
      error.value = null
      zipError.value = null
    }
  },
  { immediate: true }
)
</script>