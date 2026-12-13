---
id: variables-de-control
titulo: Reducción de varianza con variables de control
titulo_en: Control variates
alias:
  - variable de control
  - variables de control
  - control variates
modulo: 10
submodulo: '10.9'
orden: 4
nivel: intermedio
prerrequisitos:
  - estimacion-de-probabilidades-por-simulacion-monte-carlo
  - covarianza
etiquetas:
  - Monte Carlo
  - reducción de varianza
  - correlación
  - simulación
resumen: >
  Técnica que corrige el promedio de f con el error observado en otra variable g de media conocida y
  correlacionada con f. Con el coeficiente óptimo, la varianza baja por el factor 1 - ρ².
formula: '\hat\theta_c = \bar f + c\,(\bar g - \mathbb{E}[g]), \qquad c^* = -\frac{\operatorname{Cov}(f, g)}{\operatorname{Var}(g)}, \qquad \operatorname{Var}(\hat\theta_{c^*}) = \frac{\sigma_f^2(1 - \rho_{fg}^2)}{n}'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: control
    integrando: exponencial
    evaluaciones: 20
    replicas: 300
referencias:
  - clave: ross-procesos
  - clave: casella-berger
publicado: true
---

## Intuición

Un analista estima por simulación el precio de una opción financiera. En las mismas simulaciones calcula también el precio final promedio de la acción, una cantidad cuya media exacta conoce de antemano. Si en una simulación el precio promedio de la acción salió más alto que su media exacta, es probable que la opción también haya salido sobrevaluada, porque las dos cantidades se mueven juntas.

La técnica de variables de control usa ese error conocido para corregir. Se elige una variable de control $g$, correlacionada con la función de interés $f$ y con media conocida, y se ajusta el promedio de $f$ restando una fracción del error de $\bar g$. Si $g$ salió alta, se corrige $f$ hacia abajo, y viceversa.

La fracción óptima es el coeficiente de una regresión de $f$ sobre $g$, y la varianza que queda es la parte de $f$ que $g$ no explica: se multiplica por $1 - \rho^2$, con $\rho$ la correlación entre ambas. Una variable de control con correlación 0.99 reduce la varianza casi 50 veces; una sin correlación no ayuda nada.

## Definición

:::definicion[Estimador con variable de control]
Para estimar $\theta = \mathbb{E}[f(U)]$ con una variable $g(U)$ de media conocida $\mu_g$, con $n$ evaluaciones,
$$
\hat\theta_c = \bar f + c\,(\bar g - \mu_g), \qquad \bar f = \frac{1}{n}\sum_{i=1}^{n} f(U_i), \quad \bar g = \frac{1}{n}\sum_{i=1}^{n} g(U_i).
$$
Es insesgado para cualquier $c$, y su varianza es mínima con
$$
c^* = -\frac{\operatorname{Cov}(f, g)}{\operatorname{Var}(g)}, \qquad \operatorname{Var}(\hat\theta_{c^*}) = \frac{\sigma_f^2\,(1 - \rho_{fg}^2)}{n}.
$$
:::

En la práctica $c^*$ se estima con la misma muestra por mínimos cuadrados, lo que introduce un sesgo despreciable para $n$ grande.

:::nota[Qué significa cada símbolo]
- $\theta$: valor que se estima.
- $f$: función de interés; $g$: variable de control.
- $U$, $U_i$: uniformes en $(0, 1)$.
- $\mu_g = \mathbb{E}[g(U)]$: media conocida de la variable de control.
- $\bar f$, $\bar g$: promedios de $f$ y de $g$ en la muestra.
- $n$: número de evaluaciones.
- $c$: coeficiente de corrección; $c^*$: el óptimo.
- $\operatorname{Cov}(f, g)$: covarianza entre $f(U)$ y $g(U)$; $\operatorname{Var}(g)$: varianza de $g(U)$.
- $\sigma_f^2$: varianza de $f(U)$.
- $\rho_{fg}$: correlación entre $f(U)$ y $g(U)$.
:::

## Cómo usar la visualización

Arriba se dibuja la función $f$, la variable de control $g$ punteada y los puntos de la última réplica. Cada paso agrega una réplica del estimador simple y del estimador con control, con el coeficiente óptimo $c^*$ y el mismo número de evaluaciones. Los dos histogramas comparten el eje. El panel compara las varianzas simuladas con las exactas y da el factor de reducción.

Los controles eligen la integral y el número de evaluaciones.

Experimentos sugeridos:

- Con $e^u$ y $g = U$, verifica que el factor de reducción es cercano a 61.
- Cambia a la opción de compra, con el precio final descontado como control, y observa un factor cercano a 4.5.
- Cambia a la función simétrica, donde $g = U$ no está correlacionada con $f$, y observa que no hay ninguna mejora.

## Ejemplo

Se estima $\theta = \int_0^1 e^u\,du = 1.7183$ con $n = 20$ evaluaciones y la variable de control $g(U) = U$, de media conocida $1/2$.

1. Varianzas: $\sigma_f^2 = 0.2420$ y $\operatorname{Var}(U) = 1/12 = 0.0833$.
2. Covarianza: $\operatorname{Cov}(e^U, U) = \mathbb{E}[U e^U] - \theta \cdot \frac{1}{2} = 1 - 0.8591 = 0.1409$.
3. Coeficiente óptimo: $c^* = -0.1409/0.0833 = -1.690$.
4. Correlación: $\rho = 0.1409/\sqrt{0.2420 \times 0.0833} = 0.9919$, así que $1 - \rho^2 = 0.0163$.
5. Varianza con control: $0.2420 \times 0.0163/20 = 0.00020$, contra $0.0121$ del estimador simple: un factor de 61.

:::figura[El ejemplo de e^u con control U: el histograma corregido es mucho más angosto y la varianza simulada se acerca a 0.00020, contra 0.0121 del estimador simple.]{componente="SimulationLab"}
```yaml
modo: control
integrando: exponencial
evaluaciones: 20
replicas: 300
```
:::

## Propiedades

- **Factor $1 - \rho^2$.** La reducción depende solo de la correlación entre $f$ y $g$.
- **Relación con la regresión.** $\hat\theta_{c^*}$ es el intercepto de la regresión de $f$ sobre $g$ evaluado en $\mu_g$.
- **Varias variables de control.** Con un vector de controles se usa la regresión múltiple y la varianza se multiplica por $1 - R^2$.
- **Controles naturales.** En finanzas, el precio descontado de la acción tiene media conocida; en colas, el tiempo de servicio tiene media conocida.

:::figura[Propiedad de controles naturales: el precio de una opción de compra se estima con el precio final descontado de la acción como control, de media conocida 100; la varianza baja cerca de 4.5 veces.]{componente="SimulationLab"}
```yaml
modo: control
integrando: opcion
evaluaciones: 20
replicas: 300
```
:::

:::figura[Propiedad del factor 1 - ρ²: para el cuarto de círculo con control 4(1 - U²), la correlación es alta y el factor de reducción es cercano a 31.]{componente="SimulationLab"}
```yaml
modo: control
integrando: cuarto-de-circulo
evaluaciones: 20
replicas: 300
```
:::

## Errores comunes

- **Elegir un control sin correlación.** Con $f = 6U(1 - U)$ y $g = U$, la correlación es 0 y no hay mejora.
- **Usar un control de media desconocida.** Si $\mu_g$ se estima, se pierde la ventaja; la media debe conocerse exactamente.
- **Fijar $c = -1$ por costumbre.** El coeficiente debe ser el de la regresión; con otro valor la varianza puede aumentar.

:::figura[Error común: control sin correlación. Con la función simétrica y g = U, la covarianza es cero, c* = 0 y las dos varianzas coinciden.]{componente="SimulationLab"}
```yaml
modo: control
integrando: simetrica
evaluaciones: 20
replicas: 300
```
:::

## Conexiones

Mejora la [[estimacion-de-probabilidades-por-simulacion-monte-carlo|estimación por Monte Carlo]] usando la [[covarianza]] y el [[coeficiente-de-correlacion-de-pearson|coeficiente de correlación]]; su coeficiente óptimo es la pendiente de una regresión y su varianza se estudia con la [[varianza-de-un-estimador]]. Es complementaria a las [[variables-antiteticas]] y al [[muestreo-estratificado-en-monte-carlo|muestreo estratificado]].

## Formulario

:::formula[Estimador con control]
$$
\hat\theta_c = \bar f + c\,(\bar g - \mu_g)
$$

- $\hat\theta_c$: estimador corregido.
- $\bar f$, $\bar g$: promedios muestrales de $f$ y de $g$.
- $\mu_g$: media conocida de $g$.
- $c$: coeficiente de corrección.
:::

:::formula[Coeficiente óptimo]
$$
c^* = -\frac{\operatorname{Cov}(f, g)}{\operatorname{Var}(g)}
$$

- $\operatorname{Cov}(f, g)$: covarianza entre $f(U)$ y $g(U)$.
- $\operatorname{Var}(g)$: varianza de $g(U)$.
:::

:::formula[Varianza mínima]
$$
\operatorname{Var}(\hat\theta_{c^*}) = \frac{\sigma_f^2\,(1 - \rho_{fg}^2)}{n}
$$

- $\sigma_f^2$: varianza de $f(U)$.
- $\rho_{fg}$: correlación entre $f(U)$ y $g(U)$.
- $n$: número de evaluaciones.
:::

:::formula[Correlación]
$$
\rho_{fg} = \frac{\operatorname{Cov}(f, g)}{\sqrt{\operatorname{Var}(f)\operatorname{Var}(g)}}
$$

- $\operatorname{Var}(f) = \sigma_f^2$, $\operatorname{Var}(g)$: varianzas.
- $\operatorname{Cov}(f, g)$: covarianza.
:::
