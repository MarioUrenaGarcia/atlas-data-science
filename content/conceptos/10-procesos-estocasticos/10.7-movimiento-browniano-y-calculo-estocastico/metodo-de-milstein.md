---
id: metodo-de-milstein
titulo: Método de Milstein
titulo_en: Milstein method
alias:
  - esquema de Milstein
  - esquema de Itô-Taylor de orden 1
modulo: 10
submodulo: '10.7'
orden: 13
nivel: avanzado
prerrequisitos:
  - metodo-de-euler-maruyama
etiquetas:
  - simulación
  - métodos numéricos
  - ecuaciones diferenciales estocásticas
  - orden de convergencia
resumen: >
  Esquema que agrega a Euler-Maruyama el término (1/2) b b' ((ΔW)² - Δt) de la expansión de Itô-Taylor y
  sube el orden fuerte de 1/2 a 1.
formula: 'X_{k+1} = X_k + a\, \Delta t + b\, \Delta W_k + \tfrac{1}{2}\, b\, b''\, \big((\Delta W_k)^2 - \Delta t\big)'
visualizacion:
  componente: SDELab
  parametros:
    modo: esquemas
    esquema: milstein
    mu: 0.5
    sigma: 1
    trayectorias: 500
referencias:
  - clave: oksendal
publicado: true
---

## Intuición

El método de Euler-Maruyama evalúa la difusión al inicio del paso y la mantiene fija. Pero cuando la difusión depende del estado, el estado se mueve durante el paso y con él la intensidad del ruido. En el browniano geométrico, si el precio sube a mitad del paso, el ruido de la segunda mitad es más fuerte. Euler-Maruyama ignora ese efecto, y como el estado se mueve del orden de $\sqrt{\Delta t}$, el error que deja es del orden de $\Delta t$ por paso en lugar de $\Delta t^{3/2}$.

Milstein corrige exactamente ese efecto. Aplicando el lema de Itô a la difusión dentro del paso aparece el término $\tfrac{1}{2} b\, b' \big((\Delta W)^2 - \Delta t\big)$, que solo necesita la derivada de la difusión y el mismo incremento que ya se usa. Con él, el error fuerte baja como $\Delta t$ en vez de $\sqrt{\Delta t}$: para dividir el error entre 10 basta dividir el paso entre 10.

Si el ruido es aditivo, $b$ constante, la corrección es cero y los dos esquemas coinciden.

## Definición

:::definicion[Esquema de Milstein]
Para $dX_t = a(X_t)\, dt + b(X_t)\, dW_t$ con $b$ derivable:
$$
X_{k+1} = X_k + a(X_k)\, \Delta t + b(X_k)\, \Delta W_k + \tfrac{1}{2}\, b(X_k)\, b'(X_k)\, \big((\Delta W_k)^2 - \Delta t\big),
$$
con $\Delta W_k \sim \mathcal{N}(0, \Delta t)$ independientes.
:::

El término adicional proviene de $\int_{t_k}^{t_{k+1}} (W_s - W_{t_k})\, dW_s = \tfrac{1}{2}\big((\Delta W_k)^2 - \Delta t\big)$, que es la integral de Itô calculada en el paso. Con regularidad suficiente, el esquema tiene orden fuerte 1: $\mathbb{E}|X_T - X_N^{\Delta t}| \le C\, \Delta t$.

:::nota[Qué significa cada símbolo]
- $X_k$: aproximación en el tiempo $t_k$.
- $a$, $b$: deriva y difusión; $b'$: derivada de la difusión respecto al estado.
- $\Delta t$: tamaño del paso; $\Delta W_k$: incremento browniano del paso.
- $(\Delta W_k)^2 - \Delta t$: término de media cero que corrige la variación de la difusión dentro del paso.
- $C$: constante independiente de $\Delta t$.
:::

## Cómo usar la visualización

Con el browniano geométrico, cuya solución exacta se conoce, se comparan los dos esquemas movidos por el mismo ruido. Con Milstein destacado, el panel izquierdo resalta su trayectoria, que se pega a la exacta antes que la de Euler-Maruyama al refinar la rejilla. El panel derecho, en escala logarítmica, traza los errores fuertes de ambos y el débil de Euler contra $\Delta t$. El panel de valores da las pendientes.

Se controlan el esquema destacado, la deriva y la volatilidad.

Experimentos sugeridos:

- Verifica que la pendiente del error fuerte de Milstein se acerca a 1, el doble que la de Euler-Maruyama.
- Observa que con $\Delta t = 1/1024$ el error de Milstein es mucho menor que el de Euler-Maruyama.
- Baja la volatilidad a 0.2 y observa que la ventaja de Milstein se reduce, porque la corrección es proporcional a $\sigma^2$.

## Ejemplo

El mismo paso del browniano geométrico $dX = X\, dt + X\, dW$ desde $X_0 = 1$ con $\Delta t = 0.01$ y $\Delta W = 0.15$, donde $b(x) = x$ y $b'(x) = 1$:

1. Euler-Maruyama: $1 + 0.01 + 0.15 = 1.16$.
2. Corrección de Milstein: $\tfrac{1}{2} \cdot 1 \cdot 1 \cdot (0.15^2 - 0.01) = 0.5 \cdot 0.0125 = 0.00625$.
3. Milstein: $1.16 + 0.00625 = 1.16625$.
4. Exacta: $e^{0.155} = 1.16766$.
5. Errores: $0.0077$ para Euler-Maruyama y $0.0014$ para Milstein, cinco veces menor.

:::figura[El ejemplo con deriva 1 y volatilidad 1: la trayectoria de Milstein se pega a la exacta y su error fuerte baja con pendiente cercana a 1.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: milstein
mu: 1
sigma: 1
trayectorias: 1000
```
:::

## Propiedades

- **Orden fuerte 1.** El doble que Euler-Maruyama para difusiones que dependen del estado.
- **Mismo orden débil.** Para esperanzas, ambos esquemas tienen orden 1.
- **Ruido aditivo.** Si $b' = 0$, Milstein es Euler-Maruyama.
- **Varias dimensiones.** Con varios movimientos brownianos aparecen integrales dobles de Lévy, $\int (W^i_s - W^i_{t_k})\, dW^j_s$, que no se simulan con solo los incrementos.

:::figura[Propiedad de dependencia de la volatilidad: con σ = 0.2 la corrección de Milstein es pequeña y, con Δt = 1/1024, el error fuerte de Euler-Maruyama ya es apenas del orden de una milésima.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: milstein
mu: 0.5
sigma: 0.2
trayectorias: 1000
```
:::

## Errores comunes

- **Olvidar restar $\Delta t$ en la corrección.** El término es $(\Delta W)^2 - \Delta t$, con media cero; sin la resta se introduce un sesgo en la deriva.
- **Esperar mejora en esperanzas.** Si solo interesa $\mathbb{E}[g(X_T)]$, Milstein no mejora el orden débil.
- **Aplicarlo con ruido multidimensional usando solo incrementos.** El esquema completo necesita las integrales dobles de Lévy.

:::figura[Error común: esperar que Milstein mejore las esperanzas. Con deriva 2 y volatilidad 0.8, la ventaja de Milstein está en el error fuerte; el error débil de Euler ya baja con pendiente cercana a 1.]{componente="SDELab"}
```yaml
modo: esquemas
esquema: milstein
mu: 2
sigma: 0.8
trayectorias: 1000
```
:::

## Conexiones

Mejora el [[metodo-de-euler-maruyama]] con un término que sale del [[lema-de-ito]] y de la [[integral-de-ito]] calculada en un paso. Se usa para simular [[ecuaciones-diferenciales-estocasticas]] con ruido multiplicativo, como el [[movimiento-browniano-geometrico]] y el [[proceso-de-cox-ingersoll-ross]].

## Formulario

:::formula[Paso de Milstein]
$$
X_{k+1} = X_k + a(X_k)\, \Delta t + b(X_k)\, \Delta W_k + \tfrac{1}{2}\, b(X_k)\, b'(X_k)\, \big((\Delta W_k)^2 - \Delta t\big)
$$

- $a$, $b$: deriva y difusión; $b'$: derivada de la difusión.
- $\Delta t$: paso; $\Delta W_k$: incremento browniano.
:::

:::formula[Integral de Itô en un paso]
$$
\int_{t_k}^{t_{k+1}} (W_s - W_{t_k})\, dW_s = \tfrac{1}{2}\big((\Delta W_k)^2 - \Delta t\big)
$$

- $W_s - W_{t_k}$: movimiento del ruido dentro del paso.
:::

:::formula[Error fuerte]
$$
\mathbb{E}\big|X_T - X_N^{\Delta t}\big| \le C\, \Delta t
$$

- $X_T$: solución exacta; $X_N^{\Delta t}$: aproximación de Milstein.
- $C$: constante.
:::

:::formula[Milstein para el browniano geométrico]
$$
X_{k+1} = X_k\Big(1 + \mu\, \Delta t + \sigma\, \Delta W_k + \tfrac{1}{2}\sigma^2\big((\Delta W_k)^2 - \Delta t\big)\Big)
$$

- $\mu$: deriva; $\sigma$: volatilidad.
:::
