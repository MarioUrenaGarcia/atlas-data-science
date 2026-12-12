---
id: cuped-y-reduccion-de-varianza
titulo: CUPED y reducción de varianza
titulo_en: CUPED and variance reduction
alias:
  - CUPED
  - variable de control
  - ajuste por covariable previa
modulo: 5
submodulo: '5.3'
orden: 10
nivel: avanzado
prerrequisitos:
  - prueba-a-b
relaciones:
  - tipo: relacionado
    id: efecto-minimo-detectable
etiquetas:
  - reducción de varianza
  - covariables
  - variables de control
  - experimentación en línea
resumen: >
  Técnica que resta a la métrica de cada usuario la parte predecible por su comportamiento antes del
  experimento. El efecto estimado sigue siendo insesgado y su varianza se reduce en el factor 1 - ρ².
formula: 'Y^{\text{cv}} = Y - \theta\,(X - \bar{X}), \qquad \theta = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)}, \qquad \operatorname{Var}(\bar{Y}^{\text{cv}}) = (1 - \rho^2)\operatorname{Var}(\bar{Y})'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: cuped
    usuariosPorVariante: 500
    efecto: 2
    correlacion: 0.7
    media: 50
    desviacion: 15
    metrica: Minutos de uso semanal
    unidad: min
    repeticiones: 400
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

En una aplicación de música, unos usuarios escuchan 10 minutos a la semana y otros 300. Esa enorme diferencia entre personas es la mayor fuente de ruido de una prueba A/B: si al grupo de la variante le tocaron, por azar, algunos usuarios muy intensos, la variante parece mejor. Pero buena parte de esa diferencia se conoce de antemano: quien escuchaba mucho antes del experimento suele escuchar mucho durante él.

**CUPED** aprovecha esa información. A cada usuario se le resta la parte de su métrica que ya se podía predecir con su comportamiento previo: si escuchaba más que el promedio antes, se le descuenta proporcionalmente. Lo que queda es su "sorpresa" respecto de lo esperado, mucho menos variable. Como el comportamiento previo se midió antes del sorteo, no depende del tratamiento, y la diferencia entre grupos sigue estimando el mismo efecto, con mucha menos varianza: es como tener más usuarios gratis.

## Definición

:::definicion[CUPED]
Sea $Y$ la métrica durante el experimento y $X$ una covariable medida antes de la asignación, típicamente la misma métrica en un periodo previo. La métrica ajustada es
$$
Y^{\text{cv}} = Y - \theta\,(X - \bar{X}), \qquad \theta = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)},
$$
y el efecto se estima con la diferencia de medias de $Y^{\text{cv}}$ entre variante y control.
:::

Como $X$ no depende del tratamiento, $\mathbb{E}[\bar{X}_B - \bar{X}_A] = 0$ y el estimador ajustado es insesgado para el efecto. Con el valor óptimo de $\theta$, la varianza de la media ajustada es
$$
\operatorname{Var}(\bar{Y}^{\text{cv}}) = (1 - \rho^2)\operatorname{Var}(\bar{Y}),
$$
donde $\rho$ es la correlación entre $X$ y $Y$. Con $\rho = 0.7$ la varianza se reduce a la mitad, lo que equivale a duplicar el número de usuarios. En la práctica $\theta$ se estima con los datos de ambos grupos juntos.

:::nota[Qué significa cada símbolo]
- $Y$: métrica de cada usuario durante el experimento.
- $X$: covariable previa a la asignación; $\bar{X}$: su media en todos los usuarios.
- $\theta$: coeficiente de ajuste, la pendiente de la regresión de $Y$ sobre $X$.
- $Y^{\text{cv}}$: métrica ajustada.
- $\rho$: correlación entre $X$ y $Y$.
- $\bar{Y}$, $\bar{Y}^{\text{cv}}$: medias de la métrica original y de la ajustada.
:::

## Cómo usar la visualización

Cada punto es un usuario, con sus minutos antes del experimento en el eje horizontal y durante el experimento en el vertical; la recta es el ajuste con pendiente $\hat{\theta}$. El encabezado muestra $\hat{\theta}$ y el factor $1 - \rho^2$. El histograma acumula las estimaciones del efecto en 400 experimentos: barras con CUPED y línea negra sin ajuste.

Experimentos sugeridos:

- Compara los errores estándar: con $\rho = 0.7$, el de CUPED es aproximadamente 0.71 veces el original.
- Lleva la correlación a 0: los puntos forman una nube sin pendiente y CUPED ya no ayuda.
- Sube la correlación a 0.95: la reducción de varianza observada se acerca a 90 %.

## Ejemplo

En un experimento con 500 usuarios por variante, la métrica tiene desviación estándar de 15 minutos y una correlación de 0.7 con la semana anterior.

1. Sin ajuste, el error estándar de la diferencia es $15\sqrt{2/500} = 0.95$ minutos.
2. Factor de reducción: $1 - 0.7^2 = 0.51$.
3. Con CUPED: $0.95\sqrt{0.51} = 0.68$ minutos.
4. Para obtener esa precisión sin ajuste harían falta $500/0.51 \approx 980$ usuarios por variante.
5. El efecto mínimo detectable baja en la misma proporción, de $2.8 \cdot 0.95 = 2.66$ a $2.8 \cdot 0.68 = 1.90$ minutos.

:::figura[Una métrica de compras con correlación baja con el periodo previo (0.3): CUPED apenas reduce la varianza, menos de 10 %.]{componente="ABTestSimulator"}
```yaml
modo: cuped
usuariosPorVariante: 500
efecto: 1
correlacion: 0.3
media: 20
desviacion: 8
metrica: Compras mensuales
unidad: pesos
repeticiones: 400
```
:::

## Propiedades

- **Insesgado:** la covariable se mide antes de asignar, así que no puede estar afectada por el tratamiento.
- **La reducción de varianza es $\rho^2$**: depende solo de qué tan bien predice la covariable a la métrica.
- **Equivale a una regresión** de $Y$ sobre el tratamiento y $X$; es un análisis de covarianza.
- **Los usuarios nuevos no tienen historia previa**; se les asigna un valor por defecto o un indicador, y para ellos no hay ganancia.

:::figura[Propiedad de la reducción con correlación alta: con ρ = 0.9 la varianza baja a menos de una quinta parte y el histograma con CUPED es mucho más angosto que el original.]{componente="ABTestSimulator"}
```yaml
modo: cuped
usuariosPorVariante: 500
efecto: 2
correlacion: 0.9
media: 50
desviacion: 15
metrica: Minutos de uso semanal
unidad: min
repeticiones: 400
```
:::

## Errores comunes

- **Usar como covariable algo medido durante el experimento**: si el tratamiento la afecta, el ajuste sesga el efecto.
- **Estimar $\theta$ por separado en cada grupo** con muestras pequeñas: se introduce variación adicional; conviene usar todos los datos juntos.
- **Esperar ganancias con métricas sin historia**, como la conversión de usuarios nuevos.

:::figura[Error de esperar ganancias sin historia útil: si la métrica previa no se relaciona con la del experimento (correlación 0), la pendiente estimada es casi cero, CUPED no cambia nada y la reducción de varianza observada ronda 0 %.]{componente="ABTestSimulator"}
```yaml
modo: cuped
usuariosPorVariante: 500
efecto: 2
correlacion: 0
media: 50
desviacion: 15
metrica: Minutos de uso semanal
unidad: min
repeticiones: 400
```
:::

## Conexiones

CUPED usa la [[covarianza-muestral]] entre el periodo previo y el experimento, y su ganancia es el cuadrado del [[coeficiente-de-correlacion-de-pearson]]. Reduce el [[efecto-minimo-detectable]] de una [[prueba-a-b]] sin agregar usuarios, y es la versión para experimentos en línea del análisis de covarianza y de las variables de control usadas en simulación Monte Carlo.

## Formulario

:::formula[Métrica ajustada]
$$
Y^{\text{cv}} = Y - \theta\,(X - \bar{X})
$$

- $Y^{\text{cv}}$: métrica ajustada; $Y$: métrica en el experimento.
- $\theta$: coeficiente de ajuste; $X$: covariable previa; $\bar{X}$: su media en todos los usuarios.
:::

:::formula[Coeficiente óptimo]
$$
\theta = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)}
$$

- $\theta$: coeficiente que minimiza la varianza de la métrica ajustada.
- $\operatorname{Cov}(X, Y)$: covarianza entre la covariable y la métrica; $\operatorname{Var}(X)$: varianza de la covariable.
- Es la pendiente de la regresión lineal de $Y$ sobre $X$.
:::

:::formula[Reducción de varianza]
$$
\operatorname{Var}(\bar{Y}^{\text{cv}}) = (1 - \rho^2)\operatorname{Var}(\bar{Y})
$$

- $\bar{Y}^{\text{cv}}$, $\bar{Y}$: medias de la métrica ajustada y de la original.
- $\rho$: correlación entre la covariable y la métrica.
:::

:::formula[Usuarios equivalentes sin ajuste]
$$
n_{\text{equivalente}} = \frac{n}{1 - \rho^2}
$$

- $n_{\text{equivalente}}$: usuarios por variante que harían falta sin ajuste para la misma precisión.
- $n$: usuarios por variante con CUPED; $\rho$: correlación entre la covariable y la métrica.
:::
