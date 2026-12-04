<!-- This view displays a list of clients. The user can search for clients, and click on a client to redirect to another component to view that client's information -->
<template>
  <main>
    <div>
      <!--Header-->
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        Find Client
      </h1>
    </div>
    <div class="px-10 pt-20">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <!--Search Client By selection-->
        <h2 class="text-2xl font-bold">Search Client By</h2>
        <!-- Displays Client Name search field -->
        <div class="flex flex-col">
          <select
            class="rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            v-model="searchBy">
            <option value="Client Name">Client Name</option>
            <option value="Client Number">Client Number</option>
          </select>
        </div>
        <!--Input box for searching by Client First Name-->
        <div class="flex flex-col" v-if="searchBy === 'Client Name'">
          <label class="block">
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="firstName" v-on:keyup.enter="handleSubmitForm" placeholder="Enter first name" />
          </label>
        </div>
        <!--Input box for searching by Client Last Name-->
        <div class="flex flex-col" v-if="searchBy === 'Client Name'">
          <label class="block">
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="lastName" v-on:keyup.enter="handleSubmitForm" placeholder="Enter last name" />
          </label>
        </div>
        <!-- Displays Client Number search field -->
        <div class="flex flex-col" v-if="searchBy === 'Client Number'">
          <input
            class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            type="text" v-model="phoneNumber" v-on:keyup.enter="handleSubmitForm"
            placeholder="Enter Client Phone Number" />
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
          <!--Search Client button-->
          <button class="bg-red-700 text-white rounded" @click="handleSubmitForm" type="submit">
            Search Client
          </button>
        </div>
      </div>
    </div>

    <hr class="mt-10 mb-10" />
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Clients</h2>
        <h3 class="italic">Click table row to view client details</h3>
      </div>
      <!--Table showing list of Clients-->
      <div class="flex flex-col col-span-2">

        <!-- F2: Loading state -->
        <p v-if="loading" class="text-center text-gray-500 py-10">
          Loading clients...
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
        <p v-else-if="!clients || clients.length === 0" class="text-center text-gray-500 py-10">
          No clients found.
        </p>

        <!-- F3: Reusable DataTable -->
        <DataTable v-else :columns="columns" :rows="clients" @row-click="goToClient" />

      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getClients, searchClients } from '../api/api'
import { useApi } from '../composables/useApi'

// F3: Reusable DataTable component
import DataTable from '../components/datatable.vue'

const router = useRouter()

const searchBy = ref('')
const firstName = ref('')
const lastName = ref('')
const phoneNumber = ref('')

// F2: Store the most recent search for retrying requests
let lastQuery = null

// F2: Centralized asynchronous API state
const {
  data: clients,
  loading,
  error,
  execute
} = useApi((query) => {
  return query ? searchClients(query) : getClients()
})

// F3: DataTable column definitions
const columns = [
  {
    label: 'Name',
    field: 'lastName',
    render: (c) => `${c.firstName} ${c.lastName}`,
    sortValue: (c) => `${c.lastName} ${c.firstName}`
  },
  { label: 'Phone number', field: 'phoneNumber.primary' },
  { label: 'City', field: 'address.city' }
]

// F3: Navigate to the selected client's details
function goToClient(client) {
  router.push({
    name: 'clientdetails',
    params: { id: client._id }
  })
}

// F2: Load all clients and reset search fields
async function loadData() {
  if (loading.value) return

  searchBy.value = ''
  firstName.value = ''
  lastName.value = ''
  phoneNumber.value = ''

  lastQuery = null
  await execute(lastQuery)
}

// F2: Search using the shared API composable
async function handleSubmitForm() {
  if (loading.value) return

  if (searchBy.value === 'Client Name') {
    if (firstName.value || lastName.value) {
      lastQuery = {
        searchBy: 'name',
        firstName: firstName.value,
        lastName: lastName.value
      }

      await execute(lastQuery)
    }
  } else if (searchBy.value === 'Client Number') {
    if (phoneNumber.value) {
      lastQuery = {
        searchBy: 'number',
        phoneNumber: phoneNumber.value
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
