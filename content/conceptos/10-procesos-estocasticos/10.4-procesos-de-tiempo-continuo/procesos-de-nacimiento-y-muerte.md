---
id: procesos-de-nacimiento-y-muerte
titulo: Procesos de nacimiento y muerte
titulo_en: Birth-death processes
alias:
  - proceso de nacimiento y muerte
  - birth-death process
modulo: 10
submodulo: '10.4'
orden: 12
nivel: intermedio
prerrequisitos:
  - generador-infinitesimal
  - reversibilidad-y-balance-detallado
etiquetas:
  - cadenas de Markov
  - tiempo continuo
  - balance detallado
  - poblaciones
resumen: >
  Cadena de tiempo continuo sobre 0, 1, 2, ... que solo sube o baja de uno en uno, con tasas de
  nacimiento λₙ y de muerte μₙ; su estacionaria se obtiene equilibrando el flujo en cada arista.
formula: '\pi_n \lambda_n = \pi_{n+1}\mu_{n+1}, \qquad \pi_n = \pi_0 \prod_{k=1}^{n} \frac{\lambda_{k-1}}{\mu_k}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: nacimiento-muerte
    estados: ['0', '1', '2', '3', '4', '5']
    nacimientos: [3, 3, 3, 3, 3, 0]
    muertes: [0, 2, 2, 2, 2, 2]
    inicial: 2
    horizonte: 500
    semilla: 58
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una estación de bicicletas compartidas tiene cinco anclajes. Los usuarios devuelven bicicletas y otros las toman; cada devolución suma una bicicleta y cada préstamo resta una. El número de bicicletas en la estación nunca salta de 2 a 4: cambia de uno en uno.

Los procesos de nacimiento y muerte son las cadenas de tiempo continuo con esa estructura. Desde el estado $n$ solo se puede ir a $n + 1$ (un "nacimiento") o a $n - 1$ (una "muerte"), cada uno con su tasa. Las tasas pueden depender del estado: si cada bicicleta se presta por separado, la tasa de préstamos crece con el número de bicicletas; si los usuarios llegan a ritmo fijo, es constante. Modelan poblaciones, colas, inventarios y número de conexiones activas en un servidor.

Su atractivo es que la distribución de largo plazo tiene fórmula cerrada. Como el proceso vive en una línea, para pasar de $n$ a $n + 1$ hay que cruzar la arista entre ellos, y a largo plazo se cruza tantas veces hacia arriba como hacia abajo. Igualar esos dos flujos en cada arista da toda la distribución.

## Definición

:::definicion[Proceso de nacimiento y muerte]
Una cadena de Markov de tiempo continuo $\{X(t)\}$ con estados $\{0, 1, 2, \dots\}$ (o $\{0, \dots, N\}$) es de nacimiento y muerte si sus únicas tasas no nulas son
$$
q_{n,n+1} = \lambda_n \ (\text{nacimiento}), \qquad q_{n,n-1} = \mu_n \ (\text{muerte}), \qquad \mu_0 = 0.
$$
:::

Si la cadena es irreducible y la suma converge, la estacionaria cumple el balance detallado en cada arista,
$$
\pi_n \lambda_n = \pi_{n+1}\mu_{n+1}, \qquad \pi_n = \pi_0 \prod_{k=1}^{n} \frac{\lambda_{k-1}}{\mu_k}, \qquad \pi_0 = \Big(1 + \sum_{n \ge 1}\prod_{k=1}^{n}\frac{\lambda_{k-1}}{\mu_k}\Big)^{-1}.
$$

:::nota[Qué significa cada símbolo]
- $X(t)$: tamaño de la población en el instante $t$.
- $n$: estado; $N$: estado máximo cuando la capacidad es finita.
- $q_{n,n+1}$, $q_{n,n-1}$: tasas de subir y de bajar desde $n$.
- $\lambda_n$: tasa de nacimiento en el estado $n$.
- $\mu_n$: tasa de muerte en el estado $n$.
- $\pi_n$: probabilidad estacionaria del estado $n$.
- $k$: índice del producto.
- $\prod$: producto de los factores indicados.
:::

## Cómo usar la visualización

Los estados aparecen en línea, con las tasas de nacimiento sobre las flechas hacia la derecha y las de muerte sobre las flechas hacia la izquierda. Una ficha recorre la línea y, abajo, se dibuja la trayectoria en el tiempo. Las barras comparan la fracción del tiempo en cada estado con $\pi_n$. La fórmula de arriba evalúa el balance de la arista junto al estado actual.

Experimentos sugeridos:

- Observa que la ficha nunca salta dos estados de golpe.
- Deja correr hasta el final y verifica que la estación está llena cerca de 37 % del tiempo y vacía cerca de 5 %.

## Ejemplo

En la estación de cinco anclajes se devuelven bicicletas a tasa $\lambda = 3$ por hora mientras haya anclajes libres, y se toman a tasa $\mu = 2$ por hora mientras haya bicicletas.

1. Balance de cada arista: $3\pi_n = 2\pi_{n+1}$, así que $\pi_{n+1} = 1.5\,\pi_n$.
2. Entonces $\pi_n = \pi_0 (1.5)^n$ para $n = 0, \dots, 5$.
3. Normalización: $\pi_0 \sum_{n=0}^{5} 1.5^n = \pi_0 \cdot 20.78 = 1$, de donde $\pi_0 = 0.048$.
4. Estación llena: $\pi_5 = 1.5^5/20.78 = 0.365$. Ese porcentaje del tiempo un usuario que quiere devolver no encuentra anclaje.
5. Número medio de bicicletas: $\sum_n n\pi_n = 3.58$.

:::figura[El ejemplo de la estación de bicicletas: la fracción de tiempo con la estación llena se acerca a 0.365 y con la estación vacía a 0.048.]{componente="ContinuousMarkovViz"}
```yaml
modo: nacimiento-muerte
estados: ['0', '1', '2', '3', '4', '5']
nacimientos: [3, 3, 3, 3, 3, 0]
muertes: [0, 2, 2, 2, 2, 2]
inicial: 0
horizonte: 200
semilla: 8
```
:::

## Propiedades

- **Reversibilidad.** Todo proceso de nacimiento y muerte con estacionaria es reversible: cumple el balance detallado.
- **Tasas constantes.** Con $\lambda_n = \lambda$ y $\mu_n = \mu$ la estacionaria es geométrica, $\pi_n \propto (\lambda/\mu)^n$, truncada si la capacidad es finita.
- **Muertes proporcionales.** Con $\lambda_n = \lambda$ y $\mu_n = n\mu$ (cada individuo se va por su cuenta), la estacionaria es $\text{Poisson}(\lambda/\mu)$.
- **Existencia en espacios infinitos.** Hace falta que $\sum_n \prod_{k=1}^{n} \lambda_{k-1}/\mu_k < \infty$; con tasas constantes, que $\lambda < \mu$.
- **Casos particulares.** El proceso de Poisson es de nacimiento puro ($\mu_n = 0$); las colas M/M/c son de nacimiento y muerte.

:::figura[Propiedad de muertes proporcionales: visitantes llegan a un sitio web a 2 por minuto y cada uno se va a tasa 1; el número de conectados sigue una Poisson de media 2, truncada en 5.]{componente="ContinuousMarkovViz"}
```yaml
modo: nacimiento-muerte
estados: ['0', '1', '2', '3', '4', '5']
nacimientos: [2, 2, 2, 2, 2, 0]
muertes: [0, 1, 2, 3, 4, 5]
horizonte: 200
```
:::

## Errores comunes

- **Usar la tasa individual como tasa total.** Si cada uno de los $n$ individuos muere a tasa $\mu$, la tasa de muerte del estado es $n\mu$, no $\mu$.
- **Equilibrar con las tasas equivocadas.** El balance de la arista entre $n$ y $n + 1$ usa $\lambda_n$ (desde abajo) y $\mu_{n+1}$ (desde arriba), no $\lambda_{n+1}$ ni $\mu_n$.
- **Suponer que siempre hay estacionaria.** Sin capacidad máxima y con $\lambda_n \ge \mu_n$ para $n$ grande, la población crece sin control y no hay distribución límite.

:::figura[Error común: tasa individual tomada como total. Con los mismos visitantes que en la figura anterior pero con tasa de salida 1 en todos los estados, el sitio pasa la mitad del tiempo en el máximo.]{componente="ContinuousMarkovViz"}
```yaml
modo: nacimiento-muerte
estados: ['0', '1', '2', '3', '4', '5']
nacimientos: [2, 2, 2, 2, 2, 0]
muertes: [0, 1, 1, 1, 1, 1]
horizonte: 500
```
:::

## Conexiones

Es una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]] cuyo [[generador-infinitesimal]] es tridiagonal, y su estacionaria sale del [[reversibilidad-y-balance-detallado|balance detallado]]. El [[proceso-de-poisson]] es el caso de nacimiento puro y la [[distribucion-geometrica]] y la [[distribucion-de-poisson]] aparecen como estacionarias. Sus [[ecuaciones-de-kolmogorov-hacia-adelante-y-hacia-atras|ecuaciones de Kolmogorov]] solo acoplan estados vecinos.

## Formulario

:::formula[Tasas]
$$
q_{n,n+1} = \lambda_n, \qquad q_{n,n-1} = \mu_n, \qquad \mu_0 = 0
$$

- $n$: estado actual.
- $q_{n,n+1}$, $q_{n,n-1}$: tasas de subir y de bajar desde $n$.
- $\lambda_n$: tasa de nacimiento en $n$.
- $\mu_n$: tasa de muerte en $n$; $\mu_0 = 0$ porque no se baja de 0.
:::

:::formula[Balance de cada arista]
$$
\pi_n \lambda_n = \pi_{n+1}\mu_{n+1}
$$

- $\pi_n$, $\pi_{n+1}$: probabilidades estacionarias de $n$ y de $n + 1$.
- $\lambda_n$: tasa de subir de $n$ a $n + 1$.
- $\mu_{n+1}$: tasa de bajar de $n + 1$ a $n$.
:::

:::formula[Estacionaria]
$$
\pi_n = \pi_0 \prod_{k=1}^{n}\frac{\lambda_{k-1}}{\mu_k}, \qquad \pi_0 = \Big(1 + \sum_{n \ge 1}\prod_{k=1}^{n}\frac{\lambda_{k-1}}{\mu_k}\Big)^{-1}
$$

- $\pi_n$: probabilidad estacionaria de $n$; $\pi_0$: la del estado 0.
- $k$: índice del producto.
- $\lambda_{k-1}$, $\mu_k$: tasas de las aristas entre 0 y $n$.
- $\prod$: producto de los factores indicados.
:::

:::formula[Tasas constantes]
$$
\pi_n = \frac{(1 - \rho)\,\rho^n}{1 - \rho^{N+1}}, \qquad \rho = \frac{\lambda}{\mu} \ne 1
$$

- $\pi_n$: probabilidad estacionaria de $n$, con $n = 0, \dots, N$.
- $\rho$: cociente entre la tasa de nacimiento y la de muerte.
- $N$: estado máximo.
- $\lambda$, $\mu$: tasas constantes de nacimiento y de muerte.
:::

:::formula[Muertes proporcionales]
$$
\lambda_n = \lambda,\ \mu_n = n\mu \ \Longrightarrow\ \pi_n = e^{-\lambda/\mu}\frac{(\lambda/\mu)^n}{n!}
$$

- $\lambda_n$, $\mu_n$: tasas de nacimiento y de muerte en $n$.
- $\lambda$: tasa de llegadas.
- $\mu$: tasa de salida de cada individuo.
- $\pi_n$: probabilidad estacionaria de $n$; $n!$: factorial de $n$.
:::
