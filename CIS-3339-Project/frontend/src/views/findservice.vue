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
        <!-- F3: the old hand-written table is replaced by the reusable DataTable -->
        <DataTable :columns="columns" :rows="services" @row-click="goToService" />
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
// F3: useRouter lets the row click jump to the service details page
import { useRouter } from 'vue-router'
import { getServices, searchServices } from '../api/api'
import { useToast } from 'vue-toastification'
// F3: the reusable table component
import DataTable from '../components/datatable.vue'

const toast = useToast()
const router = useRouter()

// F3: starts as an empty list (not null) so the table shows "No results" until data loads
const services = ref([])
const searchBy = ref('')
const name = ref('')
const description = ref('')

// F3: one entry per table column. field = where the value lives on each service.
const columns = [
  { label: 'Service Name', field: 'name' },
  { label: 'Service Description', field: 'description' }
]

// F3: runs when a row is clicked. Same jump to service details as the old table did.
function goToService(service) {
  router.push({ name: 'servicedetails', params: { id: service._id } })
}


async function loadData() {
  // Reset the search fields.
  searchBy.value = ''
  name.value = ''
  description.value = ''

  try {
    const response = await getServices()
    services.value = response
  } catch (error) {
    toast.error(error)
  }
}


async function handleSubmitForm() {
  if (searchBy.value === 'Service Name') {
    if (name.value) {
      try {
        const query = {
          searchBy: 'name',
          name: name.value
        }

        const response = await searchServices(query)
        services.value = response
      } catch (error) {
        toast.error(error)
      }
    }
  } else if (searchBy.value === 'Service Description') {
    if (description.value) {
      try {
        const query = {
          searchBy: 'description',
          description: description.value
        }

        const response = await searchServices(query)
        services.value = response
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