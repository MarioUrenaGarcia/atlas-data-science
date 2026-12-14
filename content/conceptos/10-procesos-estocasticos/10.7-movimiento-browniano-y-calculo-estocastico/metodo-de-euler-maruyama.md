---
id: metodo-de-euler-maruyama
titulo: Método de Euler-Maruyama
titulo_en: Euler-Maruyama method
alias:
  - esquema de Euler estocástico
  - discretización de Euler
modulo: 10
submodulo: '10.7'
orden: 12
nivel: avanzado
prerrequisitos:
  - ecuaciones-diferenciales-estocasticas
etiquetas:
  - simulación
  - métodos numéricos
  - ecuaciones diferenciales estocásticas
  - orden de convergencia
resumen: >
  Esquema más simple para simular una ecuación diferencial estocástica: en cada paso suma la deriva por Δt y la
  difusión por un incremento normal. Tiene orden fuerte 1/2 y orden débil 1.
formula: 'X_{k+1} = X_k + a(X_k)\, \Delta t + b(X_k)\, \Delta W_k, \qquad \Delta W_k \sim \mathcal{N}(0, \Delta t)'
visualizacion:
  componente: SDELab
  parametros:
    modo: esquemas
    esquema: euler-maruyama
    mu: 1
    sigma: 1
    trayectorias: 500
referencias:
  - clave: oksendal
  - clave: karlin-taylor
publicado: true
---

## Intuición

Para simular una ecuación diferencial ordinaria con el método de Euler, se avanza en pasos pequeños: el estado nuevo es el anterior más la pendiente por el tamaño del paso. El método de Euler-Maruyama hace lo mismo con una ecuación estocástica, y en cada paso agrega un empujón aleatorio: la difusión evaluada en el estado actual por un incremento normal con varianza $\Delta t$.

Es fácil de programar y funciona para casi cualquier ecuación, pero su precisión es modesta. Hay dos maneras de medirla. El error fuerte compara trayectoria por trayectoria con la solución exacta movida por el mismo ruido; el error débil compara solo promedios, como la media en el tiempo final. Para Euler-Maruyama el error fuerte baja como $\sqrt{\Delta t}$: para dividirlo entre 10 hay que dividir el paso entre 100. El error débil baja como $\Delta t$, más rápido.

Cuál error importa depende del uso: para estimar un precio esperado basta el débil; para reproducir trayectorias individuales, como en un filtro, importa el fuerte.

## Definición

:::definicion[Esquema de Euler-Maruyama]
Para $dX_t = a(X_t)\, dt + b(X_t)\, dW_t$ con $X_0 = x_0$, en una rejilla $t_k = k\,\Delta t$:
$$
X_{k+1} = X_k + a(X_k)\, \Delta t + b(X_k)\, \Delta W_k, \qquad \Delta W_k = W_{t_{k+1}} - W_{t_k} \sim \mathcal{N}(0, \Delta t),
$$
con los $\Delta W_k$ independientes.
:::

:::teorema[Órdenes de convergencia]
Si $a$ y $b$ son suficientemente regulares, existen constantes $C$ tales que
$$
\mathbb{E}\big|X_T - X_N^{\Delta t}\big| \le C\,\Delta t^{1/2} \quad \text{(orden fuerte 1/2)}, \qquad \big|\mathbb{E}[g(X_T)] - \mathbb{E}[g(X_N^{\Delta t})]\big| \le C\,\Delta t \quad \text{(orden débil 1)},
$$
para funciones $g$ suaves, donde $N = T/\Delta t$.
:::

:::nota[Qué significa cada símbolo]
- $X_k$: aproximación numérica en el tiempo $t_k$.
- $a$, $b$: deriva y difusión de la ecuación.
- $\Delta t$: tamaño del paso; $N = T/\Delta t$: número de pasos.
- $\Delta W_k$: incremento browniano del paso $k$.
- $X_T$: solución exacta en el tiempo final; $X_N^{\Delta t}$: aproximación con paso $\Delta t$.
- $g$: función de la que se estima la esperanza.
- $C$: constante que no depende de $\Delta t$.
:::

## Cómo usar la visualización

Se usa el browniano geométrico porque su solución exacta se conoce. El panel izquierdo compara una trayectoria exacta con las de Euler-Maruyama y Milstein, movidas por el mismo ruido, en una rejilla que se refina en cada paso de la animación. El panel derecho, en escala logarítmica, traza contra $\Delta t$ el error fuerte medio de los dos esquemas y el error débil de Euler-Maruyama. El panel de valores da las pendientes estimadas, que son los órdenes de convergencia.

Se controlan el esquema destacado, la deriva y la volatilidad.

Experimentos sugeridos:

- Verifica que la pendiente del error fuerte de Euler-Maruyama se acerca a 1/2.
- Compara con la pendiente del error débil, cercana a 1 y bastante mayor que la del error fuerte.
- Sube la volatilidad a 2 y observa que el error crece, pero la pendiente no cambia.

## Ejemplo

Un paso del browniano geométrico $dX = X\, dt + X\, dW$ desde $X_0 = 1$ con $\Delta t = 0.01$ y un incremento $\Delta W = 0.15$:

1. Deriva por el paso: $1 \cdot 0.01 = 0.01$.
2. Difusión por el incremento: $1 \cdot 0.15 = 0.15$.
3. Euler-Maruyama: $X_1 = 1 + 0.01 + 0.15 = 1.16$.
4. Solución exacta con el mismo ruido: $\exp\big((1 - 0.5) \cdot 0.01 + 0.15\big) = e^{0.155} = 1.1677$.
5. Error del paso: $0.0077$. Lo que falta es, sobre todo, el término $\tfrac{1}{2} b\, b' \big((\Delta W)^2 - \Delta t\big) = 0.5(0.0225 - 0.01) = 0.0063$ que agrega el método de Milstein.

:::figura[El ejemplo con el browniano geométrico de deriva 1 y volatilidad 1: al refinar Δt, el error fuerte de Euler-Maruyama baja con pendiente cercana a 1/2 en la escala logarítmica.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: euler-maruyama
mu: 1
sigma: 1
trayectorias: 1000
```
:::

## Propiedades

- **Orden fuerte 1/2.** El error en cada trayectoria se reduce como $\sqrt{\Delta t}$ cuando la difusión depende del estado.
- **Orden fuerte 1 con ruido aditivo.** Si $b$ es constante, el término que falta se anula y Euler-Maruyama coincide con Milstein.
- **Orden débil 1.** Las esperanzas se aproximan con error proporcional a $\Delta t$.
- **Costo del Monte Carlo.** Con $M$ trayectorias, el error de una esperanza combina el sesgo $O(\Delta t)$ y el error estadístico $O(1/\sqrt{M})$; conviene equilibrarlos.

:::figura[Propiedad del orden con volatilidad alta: con σ = 2 los errores son mayores, pero la pendiente del error fuerte sigue cerca de 1/2.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: euler-maruyama
mu: 0.5
sigma: 2
trayectorias: 1000
```
:::

## Errores comunes

- **Generar los incrementos con varianza 1.** Deben tener varianza $\Delta t$; con $\mathcal{N}(0, 1)$ el ruido queda escalado por $1/\sqrt{\Delta t}$.
- **Comparar con la solución exacta movida por otro ruido.** El error fuerte solo tiene sentido con el mismo movimiento browniano; por eso las rejillas gruesas suman los incrementos de la fina.
- **Usarlo sin cuidado en procesos positivos.** En la raíz cuadrada del proceso de Cox-Ingersoll-Ross, un paso puede volver negativo el estado.

:::figura[Error común: esperar orden 1 de Euler-Maruyama. Con μ = 0 y σ = 1.5, el error fuerte de Euler-Maruyama baja más despacio que el de Milstein.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: euler-maruyama
mu: 0
sigma: 1.5
trayectorias: 1000
```
:::

## Conexiones

Aproxima las [[ecuaciones-diferenciales-estocasticas]], y el [[metodo-de-milstein]] lo corrige con un término del [[lema-de-ito]]. Combinado con la [[estimacion-de-probabilidades-por-simulacion-monte-carlo|simulación Monte Carlo]] estima esperanzas, y en el [[proceso-de-cox-ingersoll-ross]] muestra su principal limitación.

## Formulario

:::formula[Paso de Euler-Maruyama]
$$
X_{k+1} = X_k + a(X_k)\, \Delta t + b(X_k)\, \Delta W_k
$$

- $X_k$: aproximación en $t_k$.
- $a$, $b$: deriva y difusión.
- $\Delta t$: paso; $\Delta W_k \sim \mathcal{N}(0, \Delta t)$.
:::

:::formula[Error fuerte]
$$
\mathbb{E}\big|X_T - X_N^{\Delta t}\big| \le C\, \Delta t^{1/2}
$$

- $X_T$: solución exacta; $X_N^{\Delta t}$: aproximación.
- $C$: constante independiente de $\Delta t$.
:::

:::formula[Error débil]
$$
\big|\mathbb{E}[g(X_T)] - \mathbb{E}[g(X_N^{\Delta t})]\big| \le C\, \Delta t
$$

- $g$: función suave de la solución final.
:::

:::formula[Orden estimado]
$$
\text{orden} \approx \frac{\Delta \log(\text{error})}{\Delta \log(\Delta t)}
$$

- Pendiente de la recta de mínimos cuadrados del logaritmo del error contra el logaritmo del paso.
:::
