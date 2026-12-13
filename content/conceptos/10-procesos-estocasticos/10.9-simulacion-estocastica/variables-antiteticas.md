---
id: variables-antiteticas
titulo: Reducción de varianza con variables antitéticas
titulo_en: Antithetic variates
alias:
  - variables antitéticas
  - pares antitéticos
  - muestreo antitético
modulo: 10
submodulo: '10.9'
orden: 3
nivel: intermedio
prerrequisitos:
  - estimacion-de-probabilidades-por-simulacion-monte-carlo
  - covarianza
etiquetas:
  - Monte Carlo
  - reducción de varianza
  - covarianza negativa
  - simulación
resumen: >
  Técnica que usa cada número aleatorio U junto con su opuesto 1 - U. Si f es monótona, f(U) y f(1 - U)
  están correlacionadas negativamente y el promedio de cada par tiene menor varianza.
formula: '\hat\theta_{\text{ant}} = \frac{1}{n}\sum_{i=1}^{n/2}\big(f(U_i) + f(1 - U_i)\big), \qquad \operatorname{Var}(\hat\theta_{\text{ant}}) = \frac{\sigma^2 + \operatorname{Cov}(f(U), f(1 - U))}{n}'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: antiteticas
    integrando: exponencial
    evaluaciones: 20
    replicas: 300
referencias:
  - clave: ross-procesos
  - clave: casella-berger
publicado: true
---

## Intuición

Para estimar una integral por Monte Carlo se evalúa la función en puntos al azar y se promedia. Con 20 puntos, a veces el azar pone casi todos en la parte baja de la función y el promedio sale bajo; otras veces, en la parte alta, y sale alto. La técnica de variables antitéticas corrige ese desbalance desde el diseño: por cada punto $u$ también se usa su opuesto, $1 - u$.

Si la función es creciente, cuando $u$ cae en la parte baja, $1 - u$ cae en la parte alta, y viceversa. El promedio de cada pareja queda cerca del valor central aunque cada punto por separado esté lejos. En términos estadísticos, $f(U)$ y $f(1 - U)$ tienen covarianza negativa, y sumar dos cantidades negativamente correlacionadas reduce la varianza.

El costo es el mismo: con 20 evaluaciones se usan 10 pares. La ganancia puede ser enorme cuando la función es monótona, pero hay que tener cuidado: si la función es simétrica, $f(u) = f(1 - u)$ y cada par repite la misma información, con lo que la varianza se duplica.

## Definición

:::definicion[Estimador antitético]
Para estimar $\theta = \mathbb{E}[f(U)] = \int_0^1 f(u)\,du$ con $n$ evaluaciones, con $n$ par y $U_1, \dots, U_{n/2}$ uniformes independientes, el estimador antitético es
$$
\hat\theta_{\text{ant}} = \frac{1}{n}\sum_{i=1}^{n/2}\big(f(U_i) + f(1 - U_i)\big),
$$
y su varianza es
$$
\operatorname{Var}(\hat\theta_{\text{ant}}) = \frac{\sigma^2 + \operatorname{Cov}\big(f(U), f(1 - U)\big)}{n}, \qquad \sigma^2 = \operatorname{Var}(f(U)).
$$
:::

El estimador simple con $n$ evaluaciones independientes tiene varianza $\sigma^2/n$, así que el antitético es mejor exactamente cuando $\operatorname{Cov}(f(U), f(1 - U)) < 0$, lo que ocurre si $f$ es monótona.

:::nota[Qué significa cada símbolo]
- $\theta$: valor que se estima, la integral de $f$ en $(0, 1)$.
- $f$: función que se integra.
- $U$, $U_i$: variables uniformes en $(0, 1)$.
- $1 - U_i$: punto antitético de $U_i$.
- $n$: número de evaluaciones de $f$; $n/2$ pares.
- $\hat\theta_{\text{ant}}$: estimador antitético.
- $\sigma^2$: varianza de una evaluación $f(U)$.
- $\operatorname{Cov}(f(U), f(1 - U))$: covarianza entre una evaluación y su antitética.
:::

## Cómo usar la visualización

Arriba se dibuja la función con los puntos de la última réplica: cada punto $u$ aparece junto con $1 - u$. Cada paso agrega una réplica del estimador simple y del antitético, con el mismo número de evaluaciones, y los dos histogramas de las estimaciones comparten el eje: el más angosto es el mejor estimador. El panel compara las varianzas simuladas con las exactas y da el factor de reducción.

Los controles eligen la integral y el número de evaluaciones.

Experimentos sugeridos:

- Con $e^u$, verifica que el histograma antitético es mucho más angosto y que el factor de reducción es cercano a 31.
- Cambia a la función simétrica $6u(1 - u)$ y observa que el antitético es peor: su varianza se duplica.
- Duplica el número de evaluaciones y observa que las dos varianzas se reducen a la mitad, con el mismo factor.

## Ejemplo

Se estima $\theta = \int_0^1 e^u\,du = e - 1 = 1.7183$ con $n = 20$ evaluaciones.

1. Varianza de una evaluación: $\sigma^2 = \mathbb{E}[e^{2U}] - \theta^2 = \frac{e^2 - 1}{2} - (e - 1)^2 = 0.2420$.
2. Estimador simple: $\operatorname{Var} = 0.2420/20 = 0.0121$, desviación 0.11.
3. Covarianza antitética: $\operatorname{Cov}(e^U, e^{1 - U}) = \mathbb{E}[e^U e^{1 - U}] - \theta^2 = e - (e - 1)^2 = -0.2342$.
4. Estimador antitético: $\operatorname{Var} = (0.2420 - 0.2342)/20 = 0.00039$, desviación 0.020.
5. Factor de reducción: $0.0121/0.00039 = 31$; para igualar esa precisión, el estimador simple necesitaría unas 620 evaluaciones en lugar de 20.

:::figura[El ejemplo de e^u: con 20 evaluaciones, el histograma antitético es mucho más angosto y la varianza simulada se acerca a 0.00039, contra 0.0121 del estimador simple.]{componente="SimulationLab"}
```yaml
modo: antiteticas
integrando: exponencial
evaluaciones: 20
replicas: 300
```
:::

## Propiedades

- **Funciones monótonas.** Si $f$ es monótona, $\operatorname{Cov}(f(U), f(1 - U)) \le 0$ y la técnica nunca empeora.
- **Insesgamiento.** Cada par tiene media $\theta$, porque $1 - U$ también es uniforme.
- **Varias dimensiones.** Con un vector uniforme $\mathbf{U}$ se usa $\mathbf{1} - \mathbf{U}$; con normales, $Z$ y $-Z$.
- **Ganancia según la forma.** Para $1/(1 + u)$ el factor es 16; para el cuarto de círculo, solo 3.6, porque la función es casi plana en la mitad del intervalo.

:::figura[Propiedad de ganancia según la forma: para el cuarto de círculo 4√(1 - u²), el factor de reducción baja a 3.6.]{componente="SimulationLab"}
```yaml
modo: antiteticas
integrando: cuarto-de-circulo
evaluaciones: 20
replicas: 300
```
:::

## Errores comunes

- **Usarla con funciones simétricas.** Si $f(u) = f(1 - u)$, cada par repite el mismo valor: con $6u(1 - u)$ la varianza se duplica, de 0.010 a 0.020.
- **Contar los pares como evaluaciones independientes.** Las dos evaluaciones de un par están correlacionadas; el intervalo de confianza se construye con los promedios de los pares.
- **Esperar mejora sin monotonía.** Si $f$ sube y baja, la covarianza puede ser positiva.

:::figura[Error común: función simétrica. Con 6u(1 - u), cada punto y su antitético dan el mismo valor, y la varianza antitética es el doble de la simple.]{componente="SimulationLab"}
```yaml
modo: antiteticas
integrando: simetrica
evaluaciones: 20
replicas: 300
```
:::

## Conexiones

Mejora la [[estimacion-de-probabilidades-por-simulacion-monte-carlo|estimación por Monte Carlo]] usando la [[covarianza]] negativa entre pares, y se analiza con la [[varianza-de-un-estimador]]. Se combina con [[muestreo-por-transformada-inversa]]: si $X = F^{-1}(U)$, el antitético es $F^{-1}(1 - U)$. Las [[variables-de-control]] y el [[muestreo-estratificado-en-monte-carlo|muestreo estratificado]] son otras técnicas con el mismo objetivo.

## Formulario

:::formula[Estimador antitético]
$$
\hat\theta_{\text{ant}} = \frac{1}{n}\sum_{i=1}^{n/2}\big(f(U_i) + f(1 - U_i)\big)
$$

- $\hat\theta_{\text{ant}}$: estimador antitético de $\theta$.
- $n$: evaluaciones de $f$; $n/2$: pares.
- $U_i$: uniformes en $(0, 1)$; $1 - U_i$: sus antitéticos.
- $f$: función que se integra.
:::

:::formula[Varianza]
$$
\operatorname{Var}(\hat\theta_{\text{ant}}) = \frac{\sigma^2 + \operatorname{Cov}\big(f(U), f(1 - U)\big)}{n}
$$

- $\sigma^2 = \operatorname{Var}(f(U))$: varianza de una evaluación.
- $\operatorname{Cov}$: covarianza entre una evaluación y su antitética.
- $n$: número de evaluaciones.
:::

:::formula[Estimador simple]
$$
\hat\theta = \frac{1}{n}\sum_{i=1}^{n} f(U_i), \qquad \operatorname{Var}(\hat\theta) = \frac{\sigma^2}{n}
$$

- $\hat\theta$: promedio de $n$ evaluaciones independientes.
- $\sigma^2$: varianza de una evaluación.
:::

:::formula[Factor de reducción]
$$
\frac{\operatorname{Var}(\hat\theta)}{\operatorname{Var}(\hat\theta_{\text{ant}})} = \frac{\sigma^2}{\sigma^2 + \operatorname{Cov}(f(U), f(1 - U))}
$$

- Valores mayores que 1 indican ganancia; menores que 1, pérdida.
:::
