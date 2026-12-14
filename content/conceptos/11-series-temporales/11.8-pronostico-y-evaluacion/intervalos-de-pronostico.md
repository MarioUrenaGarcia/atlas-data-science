---
id: intervalos-de-pronostico
titulo: Intervalos de pronóstico
titulo_en: Prediction intervals
alias:
  - intervalos de predicción
  - abanico de pronóstico
  - bandas de pronóstico
modulo: 11
submodulo: '11.8'
orden: 4
nivel: intermedio
prerrequisitos:
  - pronostico-puntual-y-pronostico-probabilistico
  - intervalo-de-confianza
etiquetas:
  - pronóstico
  - incertidumbre
  - cobertura
  - bootstrap
resumen: >
  Un intervalo de pronóstico contiene el valor futuro con una probabilidad dada. Se ensancha con el horizonte y suele ser
  demasiado angosto porque ignora la incertidumbre de los parámetros y del modelo.
formula: '\hat{y}_{T+h \mid T} \pm z_{1-\alpha/2}\,\hat{\sigma}_h'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: intervalos
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un pronóstico de lluvia de 12 mm para mañana no dice si es casi seguro que caigan entre 10 y 14, o si podría caer cualquier cosa entre 0 y 40. El **intervalo de pronóstico** lo aclara: un rango que contiene el valor futuro con una probabilidad dada, por ejemplo 80 % o 95 %. Dibujados para cada horizonte, los intervalos forman el abanico que se abre hacia el futuro.

Hay que distinguirlo del intervalo de confianza. Este último acota un parámetro fijo, como una media; el de pronóstico acota una observación futura, que tiene su propio ruido. Por eso es mucho más ancho, y no se encoge a cero con más datos: aunque se conociera el modelo exacto, el valor de mañana seguiría siendo incierto.

## Definición

:::definicion[Intervalo de pronóstico]
Un intervalo $[\ell_h, u_h]$ es de nivel $1 - \alpha$ si $P(\ell_h \le y_{T+h} \le u_h \mid \mathcal{F}_T) = 1 - \alpha$. Con errores normales,

$$
\hat{y}_{T+h \mid T} \pm z_{1-\alpha/2}\,\hat{\sigma}_h,
$$

con $\hat{\sigma}_h$ la desviación estándar del error a $h$ pasos. Para un ARIMA, $\hat{\sigma}_h^2 = \hat{\sigma}^2\sum_{j=0}^{h-1}\hat{\psi}_j^2$. Sin suponer normalidad, se obtienen por **bootstrap** simulando trayectorias futuras con residuos remuestreados y tomando cuantiles.
:::

:::nota[Qué significa cada símbolo]
- $\ell_h$, $u_h$: límites del intervalo; $1 - \alpha$: nivel.
- $z_{1-\alpha/2}$: cuantil normal (1.28 para 80 %, 1.96 para 95 %).
- $\hat{\sigma}_h$: desviación estándar del error a $h$ pasos; $\hat{\psi}_j$: pesos de la representación MA infinita.
:::

## Cómo usar la visualización

Se pronostica una caminata aleatoria desde su último dato con intervalos del 80 % y del 95 %. Un selector cambia entre intervalos normales, con desviación $\hat{\sigma}\sqrt{h}$, y por bootstrap, que simulan 500 trayectorias remuestreando los cambios pasados; otro hace que los choques tengan colas pesadas. Al reproducir, los valores reales se revelan uno por paso y las lecturas cuentan cuántos caen dentro de cada intervalo.

Experimentos sugeridos: con choques de colas pesadas, comparar la cobertura de los intervalos normales y de bootstrap; cambiar la semilla y ver cuántas veces un valor sale del intervalo del 95 %.

## Ejemplo

Caminata aleatoria con $\hat{\sigma} = 5$ y último dato 200.

1. $\hat{\sigma}_h = 5\sqrt{h}$.
2. Intervalo del 95 % a 1 paso: $200 \pm 1.96 \times 5 = (190.2, 209.8)$.
3. A 9 pasos: $200 \pm 1.96 \times 15 = (170.6, 229.4)$, tres veces más ancho.

:::figura[La caminata del ejemplo con σ = 5 y último dato 200: intervalo del 95 % de 190.2 a 209.8 a un paso y de 170.6 a 229.4 a nueve pasos, tres veces más ancho.]{componente="ForecastViz"}
```yaml
modo: intervalos
sigma: 5
ultimo: 200
sigmaConocida: true
```
:::

## Propiedades

- **Se ensanchan con el horizonte.**
- **Cobertura real menor que la nominal** cuando se ignoran la incertidumbre de parámetros, la elección del modelo o cambios futuros.
- **Bootstrap** respeta la forma de la distribución de los residuos.

:::figura[Con choques de colas pesadas, los intervalos por bootstrap usan los cambios observados en lugar de suponer normalidad.]{componente="ForecastViz"}
```yaml
modo: intervalos
metodo: bootstrap
choques: t3
```
:::

## Errores comunes

- **Confundirlos con intervalos de confianza de la media.**
- **Usar intervalos normales con residuos asimétricos.**
- **Aceptar su cobertura sin verificarla** en datos de prueba.

## Conexiones

Resumen la distribución del [[pronostico-puntual-y-pronostico-probabilistico]], se diferencian del [[intervalo-de-confianza]] y su cobertura se revisa en el [[backtesting]].

## Formulario

:::formula[Intervalo normal]
$$
\hat{y}_{T+h \mid T} \pm z_{1-\alpha/2}\,\hat{\sigma}_h
$$

- $\hat{\sigma}_h$: desviación del error a $h$ pasos.
:::

:::formula[Varianza a h pasos en un ARIMA]
$$
\hat{\sigma}_h^2 = \hat{\sigma}^2\sum_{j=0}^{h-1}\hat{\psi}_j^2
$$

- $\hat{\psi}_j$: pesos psi; $\hat{\sigma}^2$: varianza del ruido.
:::
