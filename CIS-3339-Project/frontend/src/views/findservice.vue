<!-- This view shows a list of services. Users can search for services and click on a service to be redirected to another component that displays the service's details -->
<template>
  <main>
    <div>
      <!--Header-->
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        Find Services
      </h1>
    </div>
    <div class="px-10 pt-20">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <h2 class="text-2xl font-bold">Search Service By</h2>
        <!-- Displays Service Name and Description selection -->
        <div class="flex flex-col">
          <select
            class="rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            v-model="searchBy">
            <option value="Service Name">Service Name</option>
            <option value="Service Description">Service Description</option>
          </select>
        </div>
        <!--Display service name search field-->
        <div class="flex flex-col" v-if="searchBy === 'Service Name'">
          <label class="block">
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="name" v-on:keyup.enter="handleSubmitForm" placeholder="Enter service name" />
          </label>
        </div>
        <!--Display service description search field-->
        <div class="flex flex-col" v-if="searchBy === 'Service Description'">
          <label class="block">
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="description" v-on:keyup.enter="handleSubmitForm" placeholder="Enter service description" />
          </label>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div></div>
        <div></div>
        <div class="mt-5 grid-cols-2">
          <!--Clear Search button-->
          <button class="mr-10 border border-red-700 bg-white text-red-700 rounded" @click="loadData" type="submit">
            Clear Search
          </button>
          <!--Search Service button-->
          <button class="bg-red-700 text-white rounded" @click="handleSubmitForm" type="submit">
            Search Service
          </button>
        </div>
      </div>
    </div>

    <hr class="mt-10 mb-10" />
    <!-- Display Found Data -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <!--List of Services table-->
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Services</h2>
        <h3 class="italic">Click table row to view service details</h3>
      </div>

      <div class="flex flex-col col-span-2">

        <!-- F2: Loading state -->
        <p v-if="loading" class="text-center text-gray-500 py-10">
          Loading services...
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
        <p v-else-if="!services || services.length === 0" class="text-center text-gray-500 py-10">
          No services found.
        </p>

        <!-- F3: Reusable DataTable -->
        <DataTable v-else :columns="columns" :rows="services" @row-click="goToService" />
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getServices, searchServices } from '../api/api'
import { useApi } from '../composables/useApi'

// F3: Reusable DataTable component
import DataTable from '../components/datatable.vue'

const router = useRouter()

// Composition API: Reactive search fields
const searchBy = ref('')
const name = ref('')
const description = ref('')

// F2: Store the most recent search for retrying requests
let lastQuery = null

// F2: Centralized asynchronous API state
const {
  data: services,
  loading,
  error,
  execute
} = useApi((query) => {
  return query ? searchServices(query) : getServices()
})

// F3: DataTable column definitions
const columns = [
  { label: 'Service Name', field: 'name' },
  { label: 'Service Description', field: 'description' }
]

// F3: Navigate to the selected service's details
function goToService(service) {
  router.push({
    name: 'servicedetails',
    params: { id: service._id }
  })
}

// F2: Load all services and reset search fields
async function loadData() {
  if (loading.value) return

  searchBy.value = ''
  name.value = ''
  description.value = ''

  lastQuery = null
  await execute(lastQuery)
}

// F2: Search using the shared API composable
async function handleSubmitForm() {
  if (loading.value) return

  if (searchBy.value === 'Service Name') {
    if (name.value) {
      lastQuery = {
        searchBy: 'name',
        name: name.value
      }

      await execute(lastQuery)
    }
  } else if (searchBy.value === 'Service Description') {
    if (description.value) {
      lastQuery = {
        searchBy: 'description',
        description: description.value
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

onMounted(() => {
  loadData()
})
</script>