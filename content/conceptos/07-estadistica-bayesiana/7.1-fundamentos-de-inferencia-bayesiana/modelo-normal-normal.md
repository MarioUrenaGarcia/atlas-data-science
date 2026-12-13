---
id: modelo-normal-normal
titulo: Modelo normal-normal
titulo_en: Normal-normal model
alias:
  - media normal con varianza conocida
  - prior normal para la media
modulo: 7
submodulo: '7.1'
orden: 8
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
relaciones:
  - tipo: generaliza
    id: modelo-normal-con-gamma-inversa
  - tipo: relacionado
    id: modelo-beta-binomial
etiquetas:
  - modelos conjugados
  - distribución normal
  - precisión
  - mediciones
resumen: >
  Modelo para la media de datos normales con varianza conocida y prior normal. La posterior es normal,
  su precisión es la suma de precisiones y su media es un promedio ponderado por precisión.
formula: '\mu \mid x \sim \mathcal{N}\!\left(\frac{\mu_0/\tau_0^2 + n\bar{x}/\sigma^2}{1/\tau_0^2 + n/\sigma^2},\ \frac{1}{1/\tau_0^2 + n/\sigma^2}\right)'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: normal-normal
    mu0: 22
    tau0: 1.5
    sigma: 0.8
    datos: [23.1, 24.0, 22.8, 23.6, 23.9, 23.2]
    unidad: °C
    contexto: Temperatura real de un invernadero medida con un sensor de error conocido (σ = 0.8 °C).
referencias:
  - clave: gelman-bda
    capitulo: '2.5'
  - clave: bishop
    capitulo: '2.3'
  - clave: murphy
publicado: true
---

## Intuición

En un invernadero, el plan de riego indica que la temperatura debería estar cerca de 22 °C, con una duda de un grado y medio hacia arriba o hacia abajo. Un sensor da lecturas con error de 0.8 °C, conocido por su calibración. Llegan seis lecturas, todas por encima de 22.

Cada fuente de información tiene una precisión: cuánto se le puede creer. El prior tiene la precisión de una desviación de 1.5 °C; cada lectura, la de una desviación de 0.8 °C. Las precisiones se suman, y la estimación final es un promedio de la media a priori y la media de las lecturas en el que cada una pesa según su precisión. Seis lecturas precisas pesan mucho más que un prior vago, así que la estimación queda cerca de la media de las lecturas.

La posterior también es normal, pero más angosta que el prior y que la distribución de cada lectura: juntar información siempre reduce la varianza en este modelo.

## Definición

:::definicion[Modelo normal-normal con varianza conocida]
$$
\mu \sim \mathcal{N}(\mu_0, \tau_0^2), \qquad X_1, \dots, X_n \mid \mu \overset{\text{iid}}{\sim} \mathcal{N}(\mu, \sigma^2),
$$
con $\sigma^2$ conocida. La posterior es $\mu \mid x \sim \mathcal{N}(\mu_n, \tau_n^2)$ con
$$
\frac{1}{\tau_n^2} = \frac{1}{\tau_0^2} + \frac{n}{\sigma^2}, \qquad \mu_n = \tau_n^2\left(\frac{\mu_0}{\tau_0^2} + \frac{n\bar{x}}{\sigma^2}\right).
$$
:::

donde $\mu$ es el valor real desconocido; $\mu_0$ y $\tau_0^2$ son la media y la varianza del prior; $\sigma^2$ es la varianza conocida de cada observación; $n$ es el número de observaciones; $\bar{x}$ es su media; $\mu_n$ y $\tau_n^2$ son la media y la varianza posteriores. Las cantidades $1/\tau_0^2$, $n/\sigma^2$ y $1/\tau_n^2$ son precisiones.

## Cómo usar la visualización

Arriba aparecen los termómetros con cada lectura; abajo, el prior (gris discontinuo), la verosimilitud normalizada $\mathcal{N}(\bar{x}, \sigma^2/n)$ (ámbar discontinuo) y la posterior con su intervalo al 95 %. La fórmula muestra cómo crece la precisión con cada lectura.

Experimentos sugeridos:

1. Avanza una lectura y observa que la posterior pasa de 22 a 22.86 °C: una sola lectura ya pesa 0.78 frente al prior.
2. Ve al final y compara la media posterior, 23.37 °C, con la media de las lecturas, 23.43 °C.
3. En la figura de propiedades el prior tiene $\tau_0 = 0.3$ °C; observa que ahora la posterior queda a medio camino.

## Ejemplo

Prior $\mu \sim \mathcal{N}(22, 1.5^2)$; $\sigma = 0.8$ °C; lecturas $23.1,\ 24.0,\ 22.8,\ 23.6,\ 23.9,\ 23.2$, con $\bar{x} = 23.433$.

1. Precisión del prior: $1/1.5^2 = 0.444$. Precisión de los datos: $6/0.8^2 = 9.375$.
2. Precisión posterior: $0.444 + 9.375 = 9.819$, así que $\tau_n = 1/\sqrt{9.819} = 0.319$ °C.
3. Peso de los datos: $9.375/9.819 = 0.955$.
4. Media posterior: $0.045 \cdot 22 + 0.955 \cdot 23.433 = 23.368$ °C.
5. Intervalo creíble al 95 %: $23.368 \pm 1.96 \cdot 0.319 = [22.743,\ 23.994]$ °C.

:::figura[Seis lecturas del sensor: posterior N(23.368, 0.319²)]{componente="ConjugateLab"}
```yaml
modo: normal-normal
mu0: 22
tau0: 1.5
sigma: 0.8
datos: [23.1, 24.0, 22.8, 23.6, 23.9, 23.2]
unidad: °C
```
:::

## Propiedades

- **Precisiones que se suman.** $1/\tau_n^2 = 1/\tau_0^2 + n/\sigma^2$: la incertidumbre posterior no depende de los valores observados, solo de cuántos son.
- **Contracción hacia el prior.** $\mu_n = (1 - w)\mu_0 + w\bar{x}$ con $w = n\tau_0^2/(n\tau_0^2 + \sigma^2)$. Con un prior seguro, $w$ es pequeño.
- **Estadístico suficiente.** Los datos entran solo a través de $\bar{x}$ y $n$.
- **Predictiva.** Una lectura futura sigue $\mathcal{N}(\mu_n,\ \tau_n^2 + \sigma^2)$; en el ejemplo, desviación $\sqrt{0.319^2 + 0.8^2} = 0.861$ °C.

Con un prior muy seguro, $\tau_0 = 0.3$ °C, las mismas lecturas dan $w = 0.458$ y una posterior $\mathcal{N}(22.656,\ 0.221^2)$: el prior retiene más de la mitad del peso.

:::figura[Prior seguro (τ₀ = 0.3 °C): la posterior queda a medio camino, N(22.656, 0.221²)]{componente="ConjugateLab"}
```yaml
modo: normal-normal
mu0: 22
tau0: 0.3
sigma: 0.8
datos: [23.1, 24.0, 22.8, 23.6, 23.9, 23.2]
unidad: °C
```
:::

## Errores comunes

- **Promediar desviaciones en vez de precisiones.** La media posterior pondera por $1/\tau_0^2$ y $n/\sigma^2$, no por $\tau_0$ y $\sigma$.
- **Usar la desviación posterior como error de una lectura nueva.** $\tau_n = 0.319$ °C mide la incertidumbre sobre $\mu$; una lectura nueva varía con desviación $0.861$ °C.
- **Aplicar el modelo con $\sigma$ estimada como si fuera conocida.** Si $\sigma$ también se estima, la incertidumbre sobre $\mu$ es mayor y la posterior marginal es una $t$ de Student; ese caso es el [[modelo-normal-con-gamma-inversa]].

## Conexiones

Es el modelo conjugado de la [[distribucion-normal]] para la media y uno de los [[priors-conjugados]] más usados. Se generaliza al [[modelo-normal-con-gamma-inversa]] cuando la varianza es desconocida y a los modelos jerárquicos cuando hay varios grupos con su propia media. Su posterior ilustra la [[distribucion-posterior]] como compromiso entre prior y datos, igual que el [[modelo-beta-binomial]] para proporciones.

## Formulario

:::formula[Modelo normal-normal]
$$
\mu \sim \mathcal{N}(\mu_0, \tau_0^2),\qquad X_i \mid \mu \sim \mathcal{N}(\mu, \sigma^2)
$$
- $\mu$: media desconocida.
- $\mu_0$, $\tau_0^2$: media y varianza del prior.
- $\sigma^2$: varianza conocida de cada observación $X_i$.
:::

:::formula[Precisión posterior]
$$
\frac{1}{\tau_n^2} = \frac{1}{\tau_0^2} + \frac{n}{\sigma^2}
$$
- $\tau_n^2$: varianza posterior; $1/\tau_n^2$: precisión posterior.
- $n$: número de observaciones.
:::

:::formula[Media posterior]
$$
\mu_n = (1 - w)\,\mu_0 + w\,\bar{x}, \qquad w = \frac{n\tau_0^2}{n\tau_0^2 + \sigma^2}
$$
- $\bar{x}$: media de las observaciones.
- $w$: peso de los datos, entre 0 y 1.
:::

:::formula[Predictiva posterior de una observación]
$$
X_{n+1} \mid x \sim \mathcal{N}(\mu_n,\ \tau_n^2 + \sigma^2)
$$
- $X_{n+1}$: observación futura.
- $\tau_n^2$: incertidumbre sobre $\mu$; $\sigma^2$: variabilidad de cada observación.
:::
