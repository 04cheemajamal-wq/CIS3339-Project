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
        <!-- F3: the old hand-written table is replaced by the reusable DataTable -->
        <DataTable :columns="columns" :rows="events" @row-click="goToEvent" />
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
// F3: useRouter lets the row click jump to the event details page
import { useRouter } from 'vue-router'
import { getEvents, searchEvents } from '../api/api'
import { useToast } from 'vue-toastification'
// F3: the reusable table component
import DataTable from '../components/datatable.vue'

// Initialize notifications for the component.
const toast = useToast()
const router = useRouter()

// Composition API: ref() replaces the Options API data()
// properties and provides reactive state.
// F3: events starts as an empty list (not null) so the table shows "No results" until data loads
const events = ref([])
const searchBy = ref(null)
const name = ref(null)
const eventDate = ref(null)

// Track the loading state while fetching events.
const isLoading = ref(false)

// F3: one entry per table column.
// field = where the value lives on each event. Nested fields use a dot.
// The date column shows MM/DD/YYYY text, but sorts by the real date so years sort correctly.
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

// F3: runs when a row is clicked. Same jump to event details as the old table did.
function goToEvent(event) {
  router.push({ name: 'eventdetails', params: { id: event._id } })
}

// Loads the organization's events when the page opens
// or when the user clears the search.
async function loadData() {
  searchBy.value = null
  name.value = null
  eventDate.value = null

  isLoading.value = true

  try {
    const response = await getEvents()
    events.value = response
  } catch (error) {
    toast.error('Error loading events')
    console.error(error)
  } finally {
    isLoading.value = false
  }
}

// Handles searching for events by name or date.
// Refs use .value when accessed inside JavaScript.
async function handleSubmitForm() {
  if (searchBy.value === 'Event Name') {
    if (name.value) {
      try {
        const query = {
          searchBy: 'name',
          name: name.value
        }

        const response = await searchEvents(query)
        events.value = response
      } catch (error) {
        toast.error('Error searching events')
        console.error(error)
      }
    }
  } else if (searchBy.value === 'Event Date') {
    if (eventDate.value) {
      try {
        const date = new Date(eventDate.value)
        const formattedDate = date.toISOString().substring(0, 10)

        const query = {
          searchBy: 'date',
          eventDate: formattedDate
        }

        const response = await searchEvents(query)
        events.value = response
      } catch (error) {
        toast.error('Error searching events')
        console.error(error)
      }
    }
  }
}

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