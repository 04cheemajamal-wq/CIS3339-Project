<!-- This view displays a list of events. Users can search for events, and click on an event to be redirected to another component to view that event's details -->
<template>
  <main>
    <div>
      <!--Header-->
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        List of Events
      </h1>
    </div>
    <div class="px-10 pt-20">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <h2 class="text-2xl font-bold">Search Event By</h2>
        <!-- Displays Event Name or Event Date selection -->
        <div class="flex flex-col">
          <select
            class="rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            v-model="searchBy">
            <option value="Event Name">Event Name</option>
            <option value="Event Date">Event Date</option>
          </select>
        </div>
        <!--Displays event name search field-->
        <div class="flex flex-col" v-if="searchBy === 'Event Name'">
          <label class="block">
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="name" v-on:keyup.enter="handleSubmitForm" placeholder="Enter event name" />
          </label>
        </div>
        <!-- Displays event date search field -->
        <div class="flex flex-col" v-if="searchBy === 'Event Date'">
          <input
            class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            type="date" v-model="eventDate" v-on:keyup.enter="handleSubmitForm" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div></div>
        <div></div>
        <!--Clear Search button-->
        <div class="mt-5 grid-cols-2">
          <button class="mr-10 border border-red-700 bg-white text-red-700 rounded" @click="loadData" type="submit">
            Clear Search
          </button>
          <!--Search Event button-->
          <button class="bg-red-700 text-white rounded" @click="handleSubmitForm" type="submit">
            Search Event
          </button>
        </div>
      </div>
    </div>

    <hr class="mt-10 mb-10" />
    <!-- Display Found Data -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <!--Table showing List of Events-->
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Events</h2>
        <h3 class="italic">Click table row to view event details</h3>
      </div>

      <div class="flex flex-col col-span-2">

        <!-- F2: Loading state -->
        <p v-if="loading" class="text-center text-gray-500 py-10">
          Loading events...
        </p>

        <!-- F2: Error state and retry button -->
        <div v-else-if="error" class="text-center py-10">
          <p class="text-red-700 mb-4">
            {{ error }}
          </p>

          <button class="bg-red-700 text-white rounded px-4 py-2" @click="retry">
            Retry
          </button>
        </div>

        <!-- F2: Empty state -->
        <p v-else-if="!events || events.length === 0" class="text-center text-gray-500 py-10">
          No events found.
        </p>

        <!-- F3: Reusable DataTable -->
        <DataTable v-else :columns="columns" :rows="events" @row-click="goToEvent" />

      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getEvents, searchEvents } from '../api/api'
import { useApi } from '../composables/useApi'

// F3: Reusable DataTable component
import DataTable from '../components/datatable.vue'

const router = useRouter()

// Composition API: Reactive search fields
const searchBy = ref(null)
const name = ref(null)
const eventDate = ref(null)

// F2: Store the most recent search for retrying requests
let lastQuery = null

// F2: Centralized asynchronous API state
const {
  data: events,
  loading,
  error,
  execute
} = useApi((query) => {
  return query ? searchEvents(query) : getEvents()
})

// F3: DataTable column definitions
const columns = [
  { label: 'Event Name', field: 'name' },
  {
    label: 'Event Date',
    field: 'date',
    render: (e) => formatDate(e.date),
    sortValue: (e) => new Date(e.date).getTime()
  },
  { label: 'Event Address', field: 'address.line1' }
]

// F3: Navigate to the selected event's details
function goToEvent(event) {
  router.push({
    name: 'eventdetails',
    params: { id: event._id }
  })
}

// F2: Load all events and reset search fields
async function loadData() {
  if (loading.value) return

  searchBy.value = null
  name.value = null
  eventDate.value = null

  lastQuery = null
  await execute(lastQuery)
}

// F2: Search using the shared API composable
async function handleSubmitForm() {
  if (loading.value) return

  if (searchBy.value === 'Event Name') {
    if (name.value) {
      lastQuery = {
        searchBy: 'name',
        name: name.value
      }

      await execute(lastQuery)
    }
  } else if (searchBy.value === 'Event Date') {
    if (eventDate.value) {
      const date = new Date(eventDate.value)
      const formattedDate = date.toISOString().substring(0, 10)

      lastQuery = {
        searchBy: 'date',
        eventDate: formattedDate
      }

      await execute(lastQuery)
    }
  }
}

// F2: Retry the most recent API request
async function retry() {
  if (loading.value) return
  await execute(lastQuery)
}

// Preserve existing event date formatting
function formatDate(date) {
  const isoDate = new Date(date)
  const year = isoDate.getUTCFullYear()
  const month = String(isoDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(isoDate.getUTCDate()).padStart(2, '0')

  return `${month}/${day}/${year}`
}

onMounted(() => {
  loadData()
})
</script>