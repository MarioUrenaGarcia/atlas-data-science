---
id: intervalo-de-confianza-para-la-varianza
titulo: Intervalo de confianza para la varianza
titulo_en: Confidence interval for the variance
alias:
  - intervalo ji cuadrada
  - intervalo para la desviación estándar
modulo: 6
submodulo: '6.3'
orden: 6
nivel: intermedio
prerrequisitos:
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - intervalos
  - varianza
  - ji cuadrada
resumen: >
  Para una población normal, el pivote (n - 1)S²/σ² tiene distribución ji cuadrada con n - 1 grados de
  libertad, lo que da un intervalo asimétrico para la varianza. Es muy sensible a la falta de normalidad.
formula: '\Big(\frac{(n - 1)S^2}{\chi^2_{n-1,\,1-\alpha/2}},\ \frac{(n - 1)S^2}{\chi^2_{n-1,\,\alpha/2}}\Big)'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: varianza
    n: 10
    sigma: 2
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: degroot
publicado: true
---

## Intuición

En control de calidad interesa tanto el promedio como la variabilidad: un torno que produce piezas con el diámetro medio correcto pero muy variable genera desperdicio. Para acotar la varianza del proceso se usa que, con datos normales, la varianza muestral escalada sigue una distribución ji cuadrada. Esa distribución es asimétrica (tiene cola derecha larga), así que el intervalo también lo es: se extiende más hacia arriba que hacia abajo de $s^2$.

El resultado depende críticamente de la normalidad. La media muestral se beneficia del teorema central del límite; la varianza muestral mucho menos, porque su comportamiento depende de la curtosis de la población. Con colas pesadas, el intervalo ji cuadrada cubre bastante menos de lo prometido aun con muestras grandes.

## Definición

:::definicion[Intervalo para la varianza normal]
Si $X_1, \dots, X_n$ es una muestra de $\mathcal{N}(\mu, \sigma^2)$, entonces $(n - 1)S^2/\sigma^2 \sim \chi^2_{n-1}$ y
$$
\Big(\frac{(n - 1)S^2}{\chi^2_{n-1,\,1-\alpha/2}},\ \frac{(n - 1)S^2}{\chi^2_{n-1,\,\alpha/2}}\Big)
$$
es un intervalo de confianza exacto al nivel $1 - \alpha$ para $\sigma^2$. Sacando raíz cuadrada a los extremos se obtiene el intervalo para $\sigma$.
:::

:::nota[Qué significa cada símbolo]
- $S^2$: varianza muestral con divisor $n - 1$; $n$: tamaño de muestra.
- $\sigma^2$: varianza de la población; $\mu$: su media.
- $\chi^2_{n-1,\,q}$: cuantil $q$ de la ji cuadrada con $n - 1$ grados de libertad.
- $1 - \alpha$: nivel de confianza.
:::

## Cómo usar la visualización

Muestras de 10 datos normales con desviación 2, es decir, varianza 4. Cada renglón es un intervalo al 95 % para la varianza; el punto es $s^2$. Se nota la asimetría: los intervalos se extienden más a la derecha.

Experimentos sugeridos:

1. Reproducir con población normal: la cobertura ronda el 95 %.
2. Cambiar a colas pesadas: la cobertura cae claramente por debajo de 95 %, aunque la varianza verdadera siga siendo 4.
3. Con colas pesadas, subir $n$ a 200: la cobertura no se recupera; el problema no desaparece con más datos.

## Ejemplo

Los tiempos de entrega del intervalo de confianza: $n = 10$ y $s^2 = 21.78$ min$^2$.

1. Cuantiles: $\chi^2_{9,\,0.025} = 2.700$ y $\chi^2_{9,\,0.975} = 19.023$.
2. Extremo inferior: $9 \times 21.78/19.023 = 10.30$.
3. Extremo superior: $9 \times 21.78/2.700 = 72.58$.
4. Intervalo para $\sigma^2$: $(10.30,\ 72.58)$; para $\sigma$: $(3.21,\ 8.52)$ minutos.
5. El punto $s^2 = 21.78$ no está en el centro: el intervalo es asimétrico.

:::figura[Diez entregas simuladas con desviación 5: los intervalos para la varianza 25 son anchos y asimétricos.]{componente="IntervalCoverage"}
```yaml
modo: varianza
n: 10
sigma: 5
```
:::

## Propiedades

- **Exacto bajo normalidad** para cualquier $n \ge 2$.
- **Asimétrico** alrededor de $S^2$; los extremos guardan la razón $\chi^2_{n-1,\,1-\alpha/2}/\chi^2_{n-1,\,\alpha/2}$.
- **Ancho relativo grande:** con $n = 10$ el extremo superior es más de 7 veces el inferior.
- **No robusto:** la cobertura depende de la curtosis de la población.

:::figura[Cincuenta datos normales: el intervalo es más estrecho y más simétrico.]{componente="IntervalCoverage"}
```yaml
modo: varianza
n: 50
sigma: 2
```
:::

## Errores comunes

- **Aplicarlo a datos no normales confiando en el teorema central del límite.** Para la varianza no basta con aumentar $n$.
- **Construir el intervalo como $s^2 \pm$ algo.** El intervalo correcto no es simétrico alrededor de $s^2$.
- **Usar la varianza con divisor $n$ en la fórmula.** El pivote requiere $(n - 1)S^2$, que es la suma de cuadrados.

:::figura[Población con colas pesadas y 30 datos: la cobertura del intervalo ji cuadrada queda muy por debajo de 95 %.]{componente="IntervalCoverage"}
```yaml
modo: varianza
n: 30
sigma: 2
poblacion: colas-pesadas
```
:::

## Conexiones

El intervalo invierte la [[distribucion-de-la-varianza-muestral]], que usa la [[distribucion-chi-cuadrada]] y el [[teorema-de-cochran]]. Para comparar dos varianzas se usa el [[intervalo-para-la-razon-de-varianzas]].

## Formulario

:::formula[Intervalo para la varianza]
$$
\Big(\frac{(n - 1)S^2}{\chi^2_{n-1,\,1-\alpha/2}},\ \frac{(n - 1)S^2}{\chi^2_{n-1,\,\alpha/2}}\Big)
$$

- $S^2$: varianza muestral; $\chi^2_{n-1,\,q}$: cuantiles de la ji cuadrada; $n$: tamaño.
:::

:::formula[Pivote]
$$
\frac{(n - 1)S^2}{\sigma^2} \sim \chi^2_{n-1}
$$

- $\sigma^2$: varianza poblacional; válido para datos normales.
:::

:::formula[Intervalo para la desviación]
$$
\Big(\sqrt{\frac{(n - 1)S^2}{\chi^2_{n-1,\,1-\alpha/2}}},\ \sqrt{\frac{(n - 1)S^2}{\chi^2_{n-1,\,\alpha/2}}}\Big)
$$

- Raíz cuadrada de los extremos anteriores.
:::
