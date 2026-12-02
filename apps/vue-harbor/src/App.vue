<template>
  <div class="shell">
    <nav class="nav">
      <div class="brand">Harbor</div>
      <RouterLink to="/">Dashboard</RouterLink>
      <RouterLink to="/orders">Orders</RouterLink>
      <RouterLink to="/board">Board</RouterLink>
      <RouterLink to="/analytics">Analytics</RouterLink>
    </nav>
    <main>
      <RouterView />
    </main>
  </div>
</template>
