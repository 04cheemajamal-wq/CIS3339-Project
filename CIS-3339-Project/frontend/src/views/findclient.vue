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
        <!-- F3: the old hand-written table is replaced by the reusable DataTable -->
        <DataTable :columns="columns" :rows="clients" @row-click="goToClient" />
      </div>
    </div>
  </main>
</template>

<script setup>
import {ref, onMounted} from 'vue'
// F3: useRouter lets the row click jump to the client details page
import {useRouter} from 'vue-router'
import {getClients, searchClients} from '../api/api'
import {useToast} from 'vue-toastification'
// F3: the reusable table component
import DataTable from '../components/datatable.vue'

const toast = useToast()
const router = useRouter()

// F3: starts as an empty list (not null) so the table shows "No results" until data loads
const clients = ref([])
const searchBy = ref('')
const firstName = ref('')
const lastName = ref('')
const phoneNumber = ref('')

// F3: one entry per table column.
// field = where the value lives on each client. Nested fields use a dot.
// Name shows first + last, but sorts by last name first.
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

// F3: runs when a row is clicked. Same jump to client details as the old table did.
function goToClient(client) {
  router.push({ name: 'clientdetails', params: { id: client._id } })
}

async function loadData() {
  searchBy.value = ''
  firstName.value = ''
  lastName.value = ''
  phoneNumber.value = ''

  try {
    const response = await getClients()
    clients.value = response
  } catch (error) {
    toast.error(error)
  }
}
async function handleSubmitForm() {
  if (searchBy.value === 'Client Name') {
    if (firstName.value || lastName.value) {
      try {
        const query = {
          searchBy: 'name',
          firstName: firstName.value,
          lastName: lastName.value,
        }

        const response = await searchClients(query)
        clients.value = response
      } catch (error) {
        toast.error(error)
      }
    }
  } else if (searchBy.value === 'Client Number') {
    if (phoneNumber.value) {
      try {
        const query = {
          searchBy: 'number',
          phoneNumber: phoneNumber.value,
        }

        const response = await searchClients(query)
        clients.value = response
      } catch (error) {
        toast.error(error)
      }
    }
  }
}

onMounted(() => {
  loadData()
})
</script>