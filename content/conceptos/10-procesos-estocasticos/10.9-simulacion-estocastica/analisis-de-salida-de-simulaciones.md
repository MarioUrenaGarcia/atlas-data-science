---
id: analisis-de-salida-de-simulaciones
titulo: Análisis de salida de simulaciones
titulo_en: Simulation output analysis
alias:
  - análisis de resultados de simulación
  - método de lotes
  - periodo de calentamiento
modulo: 10
submodulo: '10.9'
orden: 6
nivel: intermedio
prerrequisitos:
  - simulacion-de-eventos-discretos
  - intervalo-de-confianza-para-la-media-z-y-t
etiquetas:
  - simulación
  - intervalos de confianza
  - autocorrelación
  - estado estacionario
resumen: >
  Conjunto de técnicas para obtener conclusiones válidas de una simulación: descartar el periodo de
  calentamiento y construir intervalos que tengan en cuenta la autocorrelación, como el método de lotes.
formula: '\bar W = \frac{1}{b}\sum_{j=1}^{b}\bar W_j, \qquad \bar W \pm t_{b-1,\,0.975}\,\frac{s_b}{\sqrt{b}}'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: salida
    lambda: 0.8
    clientes: 4000
    calentamiento: 500
    lotes: 20
    replicas: 100
    espera: 20
referencias:
  - clave: ross-procesos
  - clave: casella-berger
publicado: true
---

## Intuición

Una simulación de la fila de un banco entrega miles de tiempos de espera, uno por cliente. Es tentador promediarlos y calcular un intervalo de confianza con la fórmula de siempre. Pero hay dos problemas. El primero: la simulación empezó en un estado artificial, por ejemplo con el banco lleno o vacío, y los primeros clientes no representan el comportamiento de largo plazo. El segundo: las esperas de clientes consecutivos se parecen mucho, porque si un cliente esperó mucho, el siguiente probablemente también.

El análisis de salida trata ambos problemas. Para el primero, se identifica el periodo de calentamiento promediando varias corridas cliente por cliente y suavizando el resultado (el procedimiento de Welch), y se descartan esos primeros clientes. Para el segundo, se reconoce que mil esperas correlacionadas valen mucho menos que mil observaciones independientes.

El método de lotes es la solución más usada: se parte la corrida en, por ejemplo, 20 bloques largos y consecutivos, se promedia cada bloque y se trata a esos 20 promedios como casi independientes. El intervalo resultante es mucho más ancho que el ingenuo, y por eso es correcto: el intervalo ingenuo puede cubrir el valor verdadero en menos de una de cada cinco corridas.

## Definición

:::definicion[Calentamiento y método de lotes]
Sea $W_1, W_2, \dots, W_{d + n}$ la sucesión de salidas de una corrida. Se descartan las primeras $d$ (periodo de calentamiento) y las $n$ restantes se dividen en $b$ lotes consecutivos de tamaño $\ell = n/b$, con medias $\bar W_j$. El estimador puntual es $\bar W = \frac{1}{b}\sum_{j=1}^{b}\bar W_j$ y el intervalo de confianza al 95 % por lotes es
$$
\bar W \pm t_{b-1,\,0.975}\,\frac{s_b}{\sqrt{b}}, \qquad s_b^2 = \frac{1}{b - 1}\sum_{j=1}^{b}(\bar W_j - \bar W)^2.
$$
:::

El intervalo ingenuo trata las $n$ salidas como independientes, $\bar W \pm t_{n-1,\,0.975}\,s/\sqrt{n}$. Con autocorrelación positiva, su semiancho subestima la incertidumbre por un factor cercano a $\sqrt{(1 + \rho_1)/(1 - \rho_1)}$ cuando la dependencia es de tipo AR(1).

:::nota[Qué significa cada símbolo]
- $W_i$: salida número $i$ de la corrida, por ejemplo la espera del cliente $i$.
- $d$: número de salidas descartadas como calentamiento.
- $n$: número de salidas que se conservan.
- $b$: número de lotes; $\ell = n/b$: tamaño de cada lote.
- $\bar W_j$: media del lote $j$; $\bar W$: media general.
- $s_b^2$: varianza muestral de las medias de los lotes.
- $t_{b-1,\,0.975}$: cuantil 0.975 de la t de Student con $b - 1$ grados de libertad.
- $s$: desviación estándar muestral de las $n$ salidas.
- $\rho_1$: autocorrelación entre salidas consecutivas.
:::

## Cómo usar la visualización

Cada paso agrega una réplica de una cola M/M/1 cuyo primer cliente espera 20 minutos. La gráfica de la izquierda es el promedio de Welch: la espera media de cada número de cliente sobre las réplicas acumuladas, suavizada, con la espera estacionaria exacta y una línea en el fin del calentamiento. La de la derecha dibuja, para las últimas réplicas, el intervalo ingenuo y el de lotes; los que no cubren el valor verdadero se dibujan más gruesos. El panel lleva la cobertura acumulada de cada método.

Los controles fijan la tasa de llegadas, el calentamiento y el número de lotes.

Experimentos sugeridos:

- Verifica que el promedio de Welch baja desde 20 hasta estabilizarse cerca de 4 en unos cientos de clientes.
- Deja correr las 100 réplicas y compara las coberturas: cerca de 14 % para el ingenuo y 86 % para los lotes.
- Baja la tasa de llegadas a 0.5: la autocorrelación baja y la cobertura del intervalo ingenuo mejora, sin llegar a 95 %.

## Ejemplo

En una cola M/M/1 con $\lambda = 0.8$ y $\mu = 1$, la espera estacionaria es $W_q = \rho/(\mu - \lambda) = 0.8/0.2 = 4$. Cada réplica descarta 500 clientes y conserva 4000.

1. La autocorrelación entre esperas consecutivas es cercana a $\rho_1 = 0.96$.
2. Semiancho ingenuo promedio: 0.15 minutos, como si se conociera la espera con mucha precisión.
3. Con $b = 20$ lotes de 200 clientes, el semiancho promedio sube a 1.29 minutos.
4. En 100 réplicas, el intervalo ingenuo cubre el valor 4 solo en 14 % de los casos; el de lotes, en 86 %.
5. El factor $\sqrt{(1 + 0.96)/(1 - 0.96)} = 7$ explica que el intervalo correcto sea unas ocho veces más ancho que el ingenuo.

:::figura[El ejemplo de la cola M/M/1: el promedio de Welch baja de 20 a 4, el intervalo ingenuo cubre el valor verdadero cerca de 14 % de las veces y el de lotes cerca de 86 %.]{componente="SimulationLab"}
```yaml
modo: salida
lambda: 0.8
clientes: 4000
calentamiento: 500
lotes: 20
replicas: 100
espera: 20
```
:::

## Propiedades

- **Sesgo de inicialización.** Iniciar lejos del régimen estacionario sesga las primeras salidas; el sesgo decae, pero tanto más lento cuanto mayor la autocorrelación.
- **Procedimiento de Welch.** Promediar réplicas punto a punto y suavizar con una ventana móvil permite ver dónde se estabiliza la media.
- **Lotes casi independientes.** Si los lotes son mucho más largos que la memoria del proceso, sus medias son casi independientes y aproximadamente normales.
- **Réplicas independientes.** La alternativa es hacer $R$ corridas independientes y usar sus medias; cada una paga su propio calentamiento.
- **Autocorrelación y carga.** Con menos carga, la autocorrelación baja y el problema se atenúa, sin desaparecer.

:::figura[Propiedad de autocorrelación y carga: con λ = 0.5 la espera estacionaria es 1, la autocorrelación baja cerca de 0.78 y el intervalo ingenuo cubre cerca de la mitad de las veces; el de lotes, cerca de 91 %.]{componente="SimulationLab"}
```yaml
modo: salida
lambda: 0.5
clientes: 4000
calentamiento: 500
lotes: 20
replicas: 100
espera: 20
```
:::

## Errores comunes

- **Usar el intervalo ingenuo con datos autocorrelacionados.** Subestima el error y cubre el valor verdadero mucho menos de lo que promete.
- **No descartar el calentamiento en corridas cortas.** Con 300 clientes que empiezan con una espera de 40 minutos y sin calentamiento, la media de las réplicas queda cerca de 15 en lugar de 4, y ningún intervalo cubre el valor verdadero con regularidad.
- **Usar lotes demasiado cortos.** Si los lotes no son mucho más largos que la memoria del proceso, sus medias siguen correlacionadas y el intervalo sigue siendo angosto.

:::figura[Error común: sin calentamiento en corridas cortas. Con 300 clientes, espera inicial de 40 y sin descartar nada, las medias de las réplicas quedan muy por encima de 4 y los intervalos casi nunca lo cubren.]{componente="SimulationLab"}
```yaml
modo: salida
lambda: 0.8
clientes: 300
calentamiento: 0
lotes: 20
replicas: 100
espera: 40
```
:::

## Conexiones

Completa la [[simulacion-de-eventos-discretos]] con el uso correcto del [[intervalo-de-confianza-para-la-media-z-y-t|intervalo t]] y de su [[interpretacion-correcta-de-un-intervalo-de-confianza|interpretación por cobertura]]. El valor verdadero de la prueba es la espera de la [[cola-mm1]], cuya [[utilizacion-y-estabilidad-del-sistema|utilización]] controla la [[funcion-de-autocorrelacion|autocorrelación]]. La convergencia de las medias es un caso del [[teorema-ergodico-para-cadenas-de-markov|teorema ergódico]] y la normalidad de los lotes viene del [[teorema-central-del-limite]].

## Formulario

:::formula[Media por lotes]
$$
\bar W_j = \frac{1}{\ell}\sum_{i=(j-1)\ell + 1}^{j\ell} W_{d + i}, \qquad \bar W = \frac{1}{b}\sum_{j=1}^{b}\bar W_j
$$

- $\bar W_j$: media del lote $j$.
- $\ell$: tamaño de cada lote; $b$: número de lotes.
- $W_{d + i}$: salidas conservadas tras descartar $d$.
- $\bar W$: media general.
:::

:::formula[Intervalo por lotes]
$$
\bar W \pm t_{b-1,\,0.975}\,\frac{s_b}{\sqrt{b}}, \qquad s_b^2 = \frac{1}{b - 1}\sum_{j=1}^{b}(\bar W_j - \bar W)^2
$$

- $t_{b-1,\,0.975}$: cuantil de la t de Student.
- $s_b^2$: varianza de las medias de los lotes.
:::

:::formula[Intervalo ingenuo]
$$
\bar W \pm t_{n-1,\,0.975}\,\frac{s}{\sqrt{n}}
$$

- $n$: número de salidas conservadas.
- $s$: desviación estándar muestral de las salidas.
:::

:::formula[Factor de inflación para dependencia AR(1)]
$$
\sqrt{\frac{1 + \rho_1}{1 - \rho_1}}
$$

- $\rho_1$: autocorrelación entre salidas consecutivas.
:::

:::formula[Espera estacionaria de M/M/1]
$$
W_q = \frac{\rho}{\mu - \lambda}, \qquad \rho = \frac{\lambda}{\mu}
$$

- $W_q$: espera media en la fila.
- $\lambda$, $\mu$: tasas de llegadas y de servicio.
:::
